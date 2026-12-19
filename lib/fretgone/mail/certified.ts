// 代寄美国挂号信的通用部件（2026-12-19 jimmy 同意造这个“轮子”：以后哪个功能需要纸质寄送再接上）。
// 服务商 Lob（Developer 档无月费）。价目读自 help.lob.com（2026-12-19）：黑白信 $1.066、挂号 $6.95、电子回执 $2.91。
// 回执默认带上：纽约一个 2026 年的判决认为寄的时候没买回执、事后查到投递记录不算。
// 目前没有任何对外接口调用它（寄一封要花钱，谁付费还没定）；真寄还要同时满足 live 密钥和 CERTIFIED_MAIL_LIVE=1。
import { createHash } from "node:crypto";

export type MailAddress = { name: string; line1: string; line2?: string; city: string; state: string; zip: string };
export type CertifiedLetter = { from: MailAddress; to: MailAddress; text: string; returnReceipt?: boolean; description?: string };

const PRICE = { letter: 1.066, certified: 6.95, receipt: 2.91 };
/** 报给人看的预估价（美元）。超过一页的纸张费没算进去。 */
export function quoteCertified(returnReceipt = true) {
  return Math.round((PRICE.letter + PRICE.certified + (returnReceipt ? PRICE.receipt : 0)) * 100) / 100;
}

const ZIP = /^\d{5}(-\d{4})?$/;
export function addressProblems(a: MailAddress, who: string): string[] {
  const out: string[] = [];
  if (!a.name?.trim() || a.name.length > 40) out.push(`${who}: name is required, 40 characters at most`);
  if (!a.line1?.trim() || a.line1.length > 64) out.push(`${who}: street address is required, 64 characters at most`);
  if (!a.city?.trim()) out.push(`${who}: city is required`);
  if (!/^[A-Z]{2}$/.test(a.state || "")) out.push(`${who}: state must be the two letter code`);
  if (!ZIP.test(a.zip || "")) out.push(`${who}: ZIP code is not valid`);
  return out;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const lobAddress = (a: MailAddress) => ({ name: a.name.trim(), address_line1: a.line1.trim(), ...(a.line2?.trim() ? { address_line2: a.line2.trim() } : {}), address_city: a.city.trim(), address_state: a.state, address_zip: a.zip });

/** 拼出发给 Lob 的请求（不发送）。同样的内容得到同样的幂等键，重复点击不会寄两封、扣两次钱。 */
export function buildCertifiedRequest(l: CertifiedLetter) {
  const problems = [...addressProblems(l.from, "Sender"), ...addressProblems(l.to, "Recipient")];
  if (!l.text?.trim()) problems.push("The letter is empty");
  if (problems.length) throw new Error(problems.join("; "));
  const body = {
    to: lobAddress(l.to),
    from: lobAddress(l.from),
    file: `<html><body style="margin:0;padding:0.75in;font:11pt/1.5 Georgia,serif;white-space:pre-wrap">${esc(l.text.trim())}</body></html>`,
    color: false,
    mail_type: "usps_first_class",
    use_type: "operational",
    extra_service: l.returnReceipt === false ? "certified" : "certified_return_receipt",
    ...(l.description ? { description: l.description.slice(0, 255) } : {}),
  };
  return { body, idempotencyKey: createHash("sha256").update(JSON.stringify(body)).digest("hex") };
}

export async function sendCertified(l: CertifiedLetter, env: Record<string, string | undefined> = process.env, fetcher: typeof fetch = fetch) {
  const key = env.LOB_API_KEY ?? "";
  if (!key) throw new Error("Certified mail is not set up (no LOB_API_KEY)");
  const live = key.startsWith("live_");
  if (live && env.CERTIFIED_MAIL_LIVE !== "1") throw new Error("Refusing to send a paid letter: CERTIFIED_MAIL_LIVE is not 1");
  const { body, idempotencyKey } = buildCertifiedRequest(l);
  const res = await fetcher("https://api.lob.com/v1/letters", {
    method: "POST",
    headers: { authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`, "content-type": "application/json", "idempotency-key": idempotencyKey },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { id?: string; tracking_number?: string | null; url?: string; error?: { message?: string } };
  if (!res.ok || !data.id) throw new Error(data.error?.message ?? `Mail service error ${res.status}`);
  return { id: data.id, trackingNumber: data.tracking_number ?? null, preview: data.url ?? null, test: !live };
}
