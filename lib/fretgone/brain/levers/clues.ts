// “他住哪、是哪个小区”的线索（jimmy 2026-12-27 同意试做；约定 CLUES）。AI 不知道州时，先看他说过的话，再看这里（只当猜测），最后才问一句。
// 只回几行短句，每行写明是猜的、从哪来。不给街道、邮编、经纬度；什么都不新存。没确认过的不写进信。
// 整份线索只在团队测试的开关后面用；访客只用 stateGuess 那一样：他没说在哪个州时，按上网位置猜一个州（jimmy 2026-12-27 21:51Z 同意）。
import postgres from "postgres";
import { factsFor } from "@/workers/gmail/memory.mjs";
import { stateNamed } from "../states";
import { AREA_STATE } from "./area-codes";
import { isDatacenter } from "./datacenter";
import { STATES } from "./types";

export type ClueInput = {
  channel: "web" | "email" | "sms";
  /** 网页请求头（只有 web 用：邮件是我们自己的服务器转来的，它的地区不是他的）。 */
  headers?: Headers;
  /** 记录用的键：web:<浏览器号>、email:<地址>、sms:<号码>。 */
  key?: string;
  /** 邮件发件人显示名。 */
  fromName?: string;
  /** 他这一封邮件的正文（只从末尾的签名里认“城市, 州”）。 */
  text?: string;
  /** 他说过的协会名。 */
  hoaName?: string;
  /** 他到现在说过的话：里面认得出州，就不再按网络猜。 */
  said?: string;
};

/** 网页浏览器确实认得出是哪个邮箱时（binding：发信核验过的那种），带上邮件那边同样条件的小区档案。认不出就什么都没有。 */
export async function profileFor(key: string): Promise<string> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url || !key.startsWith("web:")) return "";
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const bound = await sql<{ a: string; b: string }[]>`select a, b from fretgone.binding where a = ${key} or b = ${key}`;
    const emails = [...new Set(bound.flatMap((r) => [r.a, r.b]).filter((x) => x.startsWith("email:")).map((x) => x.slice(6)))];
    // 一个浏览器对上几个邮箱：分不清眼前是哪一个，不给。
    return emails.length === 1 ? String(await factsFor(sql, emails[0])) : "";
  } catch (e) {
    console.warn("clue profile failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return "";
  } finally {
    await sql.end().catch(() => {});
  }
}

const short = (s: string) => s.replace(/[\r\n<>"]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
// stateNamed 只认 50 州的缩写。
const OTHER: Record<string, string> = { DC: "District of Columbia", PR: "Puerto Rico", VI: "U.S. Virgin Islands", GU: "Guam", MP: "Northern Mariana Islands", AS: "American Samoa" };
const stateOf = (code: string) => (/^[A-Z]{2}$/.test(code) ? OTHER[code] ?? STATES.find((s) => s.toLowerCase() === stateNamed(`[${code}]`)[0]) ?? "" : "");
/** 公共邮箱：域名说明不了什么。 */
const PUBLIC_MAIL = /^(?:gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|zoho|fastmail|comcast|verizon|att|sbcglobal|bellsouth|cox|charter|earthlink|juno|frontier|windstream|centurylink|optonline|roadrunner|rr|qq|163|126|foxmail|sina)\./i;

const notHis = (headers: Headers) => isDatacenter((headers.get("x-forwarded-for") ?? "").split(",")[0]) || /vpn|proxy|tor/.test(headers.get("x-vercel-waf-source") ?? "");
/** 访客没说在哪个州：按上网位置猜的州名，只到州。说过州、人在国外、机房或 VPN 都不猜。 */
export function stateGuess(headers: Headers, said: string): string {
  if (stateNamed(said).length || notHis(headers) || headers.get("x-vercel-ip-country") !== "US") return "";
  return stateOf(headers.get("x-vercel-ip-country-region") ?? "");
}

function network(headers: Headers): string[] {
  // 机房、VPN（含 Vercel 标了的）：位置是出口的，不是他的（2026-12-27 考试：云机器上的测试被猜成爱荷华，还照着查了法）。
  if (notHis(headers)) return [];
  const get = (n: string) => { const v = headers.get(n) ?? ""; try { return decodeURIComponent(v); } catch { return ""; } };
  const country = get("x-vercel-ip-country"), city = short(get("x-vercel-ip-city")), state = stateOf(get("x-vercel-ip-country-region"));
  if (country && country !== "US") return [`Guess from their network: connecting from outside the US (${short(country)}). The property may still be in the US.`];
  if (!state) return [];
  return [`Guess from their network: ${city ? `around ${city}, ` : ""}${state}. Often wrong (phone networks, VPN, travel, or they do not live at the property).`];
}

/** 猜的州和凭什么猜的（case-file.ts guessLine 照实告诉他）。 */
export type Guess = { state: string; by: "connection" | "signature" | "area code" };
/** 邮件：州只出现在他自己的签名里（可能是公司地址），话里没说过。话里说了的不算猜。 */
export function mailGuess(mail: string, words: string): Guess | undefined {
  const at = signedAt(mail);
  return at && !stateNamed(words.split(at.line).join("\n")).length ? { state: at.state, by: "signature" } : undefined;
}
/** 短信：区号是哪个州的。人搬了号码不换，话里说了的不猜。 */
export function phoneGuess(phone: string, words: string): Guess | undefined {
  const state = AREA_STATE.get(/^\+1(\d{3})\d{7}$/.exec(phone)?.[1] ?? "");
  return state && !stateNamed(words).length ? { state, by: "area code" } : undefined;
}

/** 签名里的“城市, 州”。只要这两样，街道和邮编不带。 */
function signature(text: string): string[] {
  const at = signedAt(text);
  return at ? [`Guess from their email signature: ${at.city}, ${at.state}. It may be a work address.`] : [];
}
function signedAt(text: string): { line: string; city: string; state: string } | undefined {
  const own = text.split(/\n\s*(?:On .{5,80}wrote:|-{3,}\s*(?:Original|Forwarded)|>)/)[0];
  for (const line of own.split("\n").map((l) => l.trim()).filter(Boolean).slice(-6).reverse()) {
    const m = /(?:^|[,|•]\s*)([A-Z][A-Za-z.'-]+(?: [A-Z][A-Za-z.'-]+){0,2}),\s*([A-Z]{2})(\s+\d{5}(?:-\d{4})?)?\s*$/.exec(line);
    // “Thanks, OK”不是地名：这几个缩写本身是词，后面有邮编才认。
    const state = m && (m[3] || !/^(?:OK|ME|IN|OR|HI|ID|LA)$/.test(m[2])) && stateOf(m[2]);
    if (m && state) return { line, city: m[1], state };
  }
  return undefined;
}

function mail(key: string, fromName: string): string[] {
  const domain = key.startsWith("email:") ? key.split("@")[1] ?? "" : "";
  const name = short(fromName);
  return [
    ...(domain && !PUBLIC_MAIL.test(domain) ? [`Guess from their email domain: ${short(domain)} (could be the association, a management company, or their employer).`] : []),
    ...(name && !name.includes("@") ? [`Name shown on their email: ${name}.`] : []),
  ];
}

function phone(key: string): string[] {
  const code = /^sms:\+1(\d{3})\d{7}$/.exec(key)?.[1];
  const state = code && AREA_STATE.get(code);
  return state ? [`Guess from their phone area code ${code}: ${state}. Numbers move with people, so this is weak.`] : [];
}

export async function cluesFor(x: ClueInput, profile: typeof profileFor = profileFor): Promise<string[]> {
  const known = x.channel === "web" && x.key ? await profile(x.key) : "";
  return [
    ...(known ? [`On file for their community, from their own earlier messages ("guess" marks what we inferred):\n${known}`] : []),
    ...(x.hoaName ? [`Association name they gave: ${short(x.hoaName)}. A state business register search on that name can show where it is.`] : []),
    ...(x.channel === "email" ? [...signature(x.text ?? ""), ...mail(x.key ?? "", x.fromName ?? "")] : []),
    ...(x.channel === "sms" ? phone(x.key ?? "") : []),
    ...(x.channel === "web" && x.headers && !stateNamed(x.said ?? "").length ? network(x.headers) : []),
  ];
}
