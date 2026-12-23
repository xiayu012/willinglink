// 访问记录（2026-12-13 jimmy：记 IP，不只 IP，能获取的信息都要获取）。每次页面/接口访问记一行：
// IP、地区、设备、来源、语言和其余请求头；浏览器里再补屏幕、时区这些。隐私政策第 1 节写明。
// 密钥类的东西不落库：cookie、授权头、各种 token，以及链接里当口令用的长串。
import postgres from "postgres";

const SECRET_HEADER = /cookie|authorization|token|secret|signature|api-?key|sc-headers|proxy-signature|password/i;
const SECRET_PARAM = /token|code|key|secret|sig|password|auth/i;

/** 链接里 16 位以上的长串当口令处理（/board/<token> 之类），换成 :id。 */
const hideSegments = (path: string) =>
  path
    .split("/")
    .map((s) => (/^[A-Za-z0-9_.-]{16,}$/.test(s) && /\d/.test(s) ? ":id" : s))
    .join("/");

export function cleanUrl(value: string): string {
  if (!value) return "";
  try {
    const absolute = /^https?:/i.test(value);
    const u = new URL(value, "https://fretgone.com");
    for (const k of [...u.searchParams.keys()]) if (SECRET_PARAM.test(k)) u.searchParams.set(k, "hidden");
    return `${absolute ? u.origin : ""}${hideSegments(u.pathname)}${u.search}`.slice(0, 500);
  } catch {
    return "";
  }
}

const decode = (s: string | null) => {
  if (!s) return null;
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** 浏览器固定编号的 cookie（认出"同一个人"，lib 见 workers/gmail/people.mjs）。 */
export const VID_COOKIE = "fg_vid";
export const readVid = (headers: Headers) => (headers.get("cookie") ?? "").match(/(?:^|;\s*)fg_vid=([a-z0-9-]{8,40})/)?.[1] ?? null;

/** "自己人 / 测试"标记（2026-12-18 jimmy：别再靠猜）。自己人或测试脚本打开任意页面时加 ?team=1，
 *  服务器就在这个浏览器里种 fg_team=1；此后这个浏览器的每条访问记录都带 x-fg-team，people.mjs 直接认成 team。
 *  不是密钥，只是个标签；别人手动加了也只会把自己算成"自己人"，不会伤到任何别人。 */
export const TEAM_COOKIE = "fg_team";
export const readTeam = (headers: Headers) => /(?:^|;\s*)fg_team=1(?:;|$)/.test(headers.get("cookie") ?? "");
export const teamCookie = `${TEAM_COOKIE}=1; Path=/; Max-Age=63072000; SameSite=Lax; Secure`;

export function visitRow(headers: Headers, url: string, method: string) {
  const h = (name: string) => headers.get(name)?.slice(0, 500) ?? null;
  const rest: Record<string, string> = {};
  headers.forEach((value, name) => {
    if (SECRET_HEADER.test(name)) return;
    rest[name] = (name === "referer" || name === "x-url" || name.endsWith("-url") ? cleanUrl(value) : value).slice(0, 300);
  });
  if (readTeam(headers)) rest["x-fg-team"] = "1";
  return {
    vid: readVid(headers),
    ip: h("x-real-ip") ?? h("x-forwarded-for")?.split(",")[0].trim() ?? null,
    country: h("x-vercel-ip-country"),
    region: h("x-vercel-ip-country-region"),
    city: decode(h("x-vercel-ip-city")),
    latitude: h("x-vercel-ip-latitude"),
    longitude: h("x-vercel-ip-longitude"),
    timezone: h("x-vercel-ip-timezone"),
    postal: h("x-vercel-ip-postal-code"),
    ua: h("user-agent"),
    referer: cleanUrl(h("referer") ?? "") || null,
    language: h("accept-language"),
    method,
    path: cleanUrl(url),
    headers: rest,
  };
}

export async function saveVisit(headers: Headers, url: string, method: string, client: Record<string, unknown> | null = null, vid: string | null = null) {
  const db = process.env.POSTGRES_URL?.trim();
  if (!db) return;
  const v = visitRow(headers, url, method);
  const sql = postgres(db, { max: 1, idle_timeout: 5 });
  try {
    await sql`insert into fretgone.visit (ip, country, region, city, latitude, longitude, timezone, postal, ua, referer, language, method, path, headers, client, vid)
      values (${v.ip}, ${v.country}, ${v.region}, ${v.city}, ${v.latitude}, ${v.longitude}, ${v.timezone}, ${v.postal}, ${v.ua}, ${v.referer}, ${v.language}, ${v.method}, ${v.path},
        ${JSON.stringify(v.headers)}::text::jsonb, ${client ? JSON.stringify(client) : null}::text::jsonb, ${vid ?? v.vid})`;
  } catch (e) {
    console.warn("visit not saved", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 代理层要不要记这次请求：页面和接口记，静态资源、预取、服务器之间的回调不记。 */
export function shouldLogVisit(pathname: string, headers: Headers) {
  if (headers.has("next-router-prefetch") || headers.get("purpose") === "prefetch") return false;
  if (/^\/(?:_next|_vercel|ping|api\/(?:auth|cron|twilio|coliving)|api\/fretgone\/(?:visit|feature-request))(?:\/|$)/.test(pathname)) return false;
  // 带扩展名的是静态文件；给 AI 读的 .md / .txt / .json 除外。
  return !/\.[a-z0-9]{2,5}$/i.test(pathname) || /\.(md|txt|json)$/i.test(pathname);
}
