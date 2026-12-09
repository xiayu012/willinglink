import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import postgres from "postgres";
import { displayName, outcome, type Member } from "./rules";

// 电话主持人：Twilio 拨进 Google Meet 的电话号码，用固定流程主持表决。
// 只当场听"yes/no"并复述，不录音、不存音频（Twilio 通话不开启 record）。
// 所有说出口的话来自本文件的固定流程，表决结果和邮件流程共用同一张成员表。

export const base = () => (process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "");

export function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("no database");
  return postgres(url, { max: 1, idle_timeout: 5 });
}

const esc = (t: string) => t.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
export const say = (t: string) => `<Say voice="Polly.Joanna">${esc(t)}</Say>`;
export const twiml = (inner: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`, { headers: { "content-type": "text/xml" } });

/** 流程里每一步的地址都带签名，防止别人伪造步骤乱改投票。 */
function mac(q: string) {
  return createHmac("sha256", process.env.TWILIO_AUTH_TOKEN?.trim() || "x").update(q).digest("base64url").slice(0, 22);
}
export function stepUrl(id: string, s: string, i = 0, r = 0) {
  const q = `id=${id}&s=${s}&i=${i}&r=${r}`;
  return `${base()}/api/fretgone/board-meeting/voice/step?${q}&k=${mac(q)}`;
}
export function checkStep(u: URL) {
  const q = `id=${u.searchParams.get("id")}&s=${u.searchParams.get("s")}&i=${u.searchParams.get("i")}&r=${u.searchParams.get("r")}`;
  const k = Buffer.from(u.searchParams.get("k") || ""), e = Buffer.from(mac(q));
  return k.length === e.length && timingSafeEqual(k, e);
}

/** Twilio 回调验签：URL 用我们自己的公开地址重建。 */
export function verifyTwilio(request: Request, params: Record<string, string>) {
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const sig = request.headers.get("x-twilio-signature");
  if (!token || !sig) return false;
  const u = new URL(request.url);
  let payload = `${base()}${u.pathname}${u.search}`;
  for (const k of Object.keys(params).sort()) payload += k + params[k];
  const a = Buffer.from(createHmac("sha1", token).update(payload, "utf8").digest("base64")), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** 用 Twilio REST 拨号；支持 API Key 或 Auth Token 两种凭据。 */
export async function placeCall(to: string, pin: string, url: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const user = process.env.TWILIO_API_KEY_SID?.trim() || sid;
  const pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!sid || !user || !pass) throw new Error("Twilio voice is not configured");
  const auth = `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
  const from = process.env.TWILIO_VOICE_FROM?.trim() || (await serviceNumber(sid, auth));
  if (!from) throw new Error("No Twilio number to call from");
  // Meet 接通后先播欢迎语再要 PIN：等几秒再按键。
  const params = new URLSearchParams({ To: to, From: from, Url: url, SendDigits: `wwwwwwww${pin}#`, Timeout: "30", TimeLimit: "2700", StatusCallback: `${base()}/api/fretgone/board-meeting/voice/status` });
  // 状态回调事件要分多个参数传（一个空格分隔的值会被 Twilio 拒绝，错误 21626）。
  for (const ev of ["initiated", "ringing", "answered", "completed"]) params.append("StatusCallbackEvent", ev);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
    method: "POST",
    headers: { authorization: auth, "content-type": "application/x-www-form-urlencoded" },
    body: params,
  });
  const body = await res.json().catch(() => ({}));
  console.log(`voice call placed: from=${from.slice(0, 5)}… status=${res.status} ${body?.status ?? ""}`);
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${body?.message ?? ""}`.slice(0, 200));
  return body.sid as string;
}

export function parseSpokenVote(t: string): "yes" | "no" | null {
  const s = ` ${t.toLowerCase().replace(/[^a-z ]/g, " ")} `;
  const yes = /\b(yes|yeah|yep|aye|i do|approve|in favor|for)\b/.test(s);
  const no = /\b(no|nay|nope|against|oppose|opposed)\b/.test(s);
  return yes === no ? null : yes ? "yes" : "no";
}

export function spokenName(m: Member, i: number) {
  return m.name ? displayName(m) : `director number ${i + 1}`;
}
export { outcome };

/** 没单独配打电话号码时，用短信服务里的号码（同一个号码通常也能打电话）。 */
async function serviceNumber(sid: string, auth: string) {
  const svc = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim();
  const url = svc
    ? `https://messaging.twilio.com/v1/Services/${svc}/PhoneNumbers?PageSize=20`
    : `https://api.twilio.com/2010-04-01/Accounts/${sid}/IncomingPhoneNumbers.json?PageSize=20`;
  const res = await fetch(url, { headers: { authorization: auth } });
  const body = await res.json().catch(() => ({}));
  const list: { phone_number?: string; capabilities?: unknown }[] = body.phone_numbers ?? body.incoming_phone_numbers ?? [];
  const voice = list.find((n) => JSON.stringify(n.capabilities ?? "").toLowerCase().includes("voice")) ?? list[0];
  console.info(`twilio numbers found: ${list.length}`);
  return voice?.phone_number ?? null;
}
