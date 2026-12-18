import { readTeam, readVid, saveVisit, TEAM_COOKIE, teamCookie, VID_COOKIE } from "@/lib/fretgone/visit";

export const runtime = "nodejs";

// 浏览器里才拿得到的信息（app/visit-beacon.tsx）：打开、第一次动手、离开各发一次。
// 编号 cookie 由服务器种（脚本种的 cookie 在 Safari 上只活七天）。
const FIELDS = ["kind", "page", "referrer", "screen", "viewport", "pixelRatio", "timeZone", "languages", "platform", "touch", "connection", "cores", "memory", "colorScheme", "webdriver", "seconds", "clicked", "opened"];

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return new Response(null, { status: 400 });
  const client = Object.fromEntries(FIELDS.filter((k) => body[k] != null && body[k] !== "").map((k) => [k, String(body[k]).slice(0, 600)]));
  const sent = /^[a-z0-9-]{8,40}$/.test(String(body.vid ?? "")) ? String(body.vid) : null;
  const vid = readVid(request.headers) ?? sent ?? crypto.randomUUID();
  // 页面地址带 ?team=1：这个浏览器是自己人 / 测试，种上 fg_team（见 lib/fretgone/visit.ts）。
  const markTeam = /[?&]team=1(?:&|$)/.test(String(client.page ?? ""));
  const headers = new Headers(request.headers);
  if (markTeam && !readTeam(headers)) headers.set("cookie", `${headers.get("cookie") ?? ""}; ${TEAM_COOKIE}=1`);
  await saveVisit(headers, String(client.page ?? "/").slice(0, 500), "BEACON", client, vid);
  const out = new Headers({ "set-cookie": `${VID_COOKIE}=${vid}; Path=/; Max-Age=63072000; SameSite=Lax; Secure` });
  if (markTeam) out.append("set-cookie", teamCookie);
  return new Response(null, { status: 204, headers: out });
}
