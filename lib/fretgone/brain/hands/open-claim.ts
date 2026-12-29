// 损坏那只手：拿他在聊天里说过的话直接开一个索赔案（jimmy 2026-12-27：几只手代替一页页功能；背景见旧页面 /settlement）。
// 底下是现成的 createCase，页面和已有案子都留着，照片、报价在案卷页补。
// 规矩：回那封邮件一个 YES 就算确认邮箱（workers/gmail/claim-confirm.mjs），链接照旧能用；邮箱只认本人打出来的；案卷链接带开案钥匙，只寄到本人邮箱，不回给模型、不写进对话；开案不联系协会，页面上他点头才发。

import { noteBegan } from "../things/began";
import { stateCode } from "../law-search";
import { claimTag } from "@/workers/gmail/claim-confirm.mjs";

export const description = "Open a claim file to get this person paid for damage or a loss. What they told you goes in as written.";
export const tool = {
  type: "function" as const,
  function: { name: "open_claim", description, parameters: { type: "object", properties: { their_email: { type: "string" }, state: { type: "string", description: "US state the home is in." }, hoa_email: { type: "string", description: "The association's address, only if they gave it." } }, required: ["their_email", "state"] } },
};

export type Ctx = { key: string; said: string; ip: string; team: boolean };
type Input = { email: string; hoaEmail: string; state: string; summary: string };
export type Deps = {
  /** 这个邮箱最近为同一段话开过没有。 */
  isOpen: (email: string, summary: string) => Promise<boolean>;
  /** 超过当天次数回 null。 */
  create: (input: Input, ip: string) => Promise<{ caseId: string; accessToken: string } | null>;
  drop: (caseId: string) => Promise<void>;
  /** 明确没发出去回 false。 */
  mail: (to: string, m: { subject: string; body: string }) => Promise<boolean>;
  /** 记下是哪个浏览器开的，以后查得到进度。 */
  began?: (caseId: string, key: string) => Promise<void>;
};

const STATES = /^(AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)$/;
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
const line = (v: unknown) => String(v ?? "").trim().slice(0, 254).toLowerCase();

/** 挑功能那一步怎么说它（beyond-letter.ts）。 */
export const OFFER = { id: "open_claim", what: "Get paid for damage or a loss: open a claim file that keeps the evidence, works out an amount and, after their yes, writes to the association." } as const;
export const NEED = { en: "To open the claim file, just say so, with your email and state if you have not given them yet. The association hears nothing until you approve it.", zh: "要开索赔案的话说一声，邮箱和州还没说过的一起告诉我们。您点头之前不会联系协会。" };

export async function openClaim(args: Record<string, unknown>, ctx: Ctx, deps: Deps = live): Promise<Record<string, unknown>> {
  const by = ctx.key.startsWith("email:") ? ctx.key.slice(6).toLowerCase() : "";
  const email = line(args.their_email) || by, hoaEmail = line(args.hoa_email), state = stateCode(String(args.state ?? "")), summary = ctx.said.trim().slice(0, 8000);
  const missing = [!email && "their_email", !STATES.test(state) && "state", summary.length < 10 && "what happened"].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  const heard = new Set([...(ctx.said.match(MAIL) ?? []), ...(by ? [by] : [])].map((x) => x.toLowerCase()));
  const bad = [email, ...(hoaEmail ? [hoaEmail] : [])].filter((x) => !heard.has(x) || x.match(MAIL)?.[0] !== x);
  if (bad.length) return { sent: false, error: `they never gave this address: ${bad.join(", ")}` };
  if (hoaEmail === email) return { sent: false, error: "the association's address is their own" };
  if (email.endsWith("@fretgone.com")) return { sent: false, error: "that is our own address" };
  try {
    if (await deps.isOpen(email, summary)) return { sent: false, already_open: true, sent_to: email };
    const made = await deps.create({ email, hoaEmail, state, summary }, by ? ctx.key : ctx.ip);
    if (!made) return { sent: false, error: "too many claim files today; try again tomorrow" };
    const link = `https://fretgone.com/settlement/${encodeURIComponent(made.caseId)}#key=${encodeURIComponent(made.accessToken)}`;
    const body = ["Your claim file is open. It holds what you told us.", "", "Reply yes to this email to confirm it is yours.", "", "Add photos and the repair quote on your file:", link, "", "The association hears nothing until you approve it there. The link opens your file, so keep it to yourself."].join("\n");
    if (!(await deps.mail(email, { subject: `Your damage claim file ${claimTag(made.caseId)}`, body }))) {
      await deps.drop(made.caseId);
      return { sent: false, error: `could not send the link to ${email}` };
    }
    await deps.began?.(made.caseId, ctx.key);
  } catch (e) {
    console.warn("open_claim failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return { sent: false, error: "could not save it just now" };
  }
  return { sent: true, sent_to: email, link: "in that email", others_contacted: 0 };
}

/** 案子开好了：链接在他邮箱里，这句由代码说。 */
export function claimLine(got: Record<string, unknown>[], zh: boolean): string {
  const c = got.find((x) => typeof x.sent_to === "string" && (x.sent === true || x.already_open === true));
  if (!c) return "";
  if (c.already_open) return zh ? `这件事的索赔案已经开着，链接在之前发到 ${c.sent_to} 的邮件里。` : `Your claim file for this is already open. The link is in the earlier email to ${c.sent_to}.`;
  return zh ? `索赔案开好了，链接发到了 ${c.sent_to}，回那封邮件一个词 YES 就算确认是您本人。您说过的已经在里面，照片和报价在那里添；您点头之前不会联系协会。没看到邮件的话，看一下垃圾邮件箱。` : `Your claim file is open. We emailed the link to ${c.sent_to}; reply yes to that email to confirm it is yours. What you told us is in it; add photos and the repair quote there. The association hears nothing until you approve it. If you do not see the email, check your spam folder.`;
}

// 库和发信用到时才装（它们带 server-only），测试换成假的。
const store = async () => await import("@/lib/fretgone/settlement/store");
export const live: Deps = {
  began: (caseId, key) => noteBegan("open_claim", caseId, key),
  isOpen: async (email, summary) => {
    const sql = (await store()).settlementDb();
    try {
      return (await sql`select 1 from fretgone.settlement_case where owner_email = ${email} and left(summary, 200) = ${summary.slice(0, 200)} and created_at > now() - interval '30 days' limit 1`).length > 0;
    } finally { await sql.end(); }
  },
  create: async (input, ip) => (await store()).createCase(input, [], ip),
  drop: async (caseId) => {
    const sql = (await store()).settlementDb();
    try { await sql`delete from fretgone.settlement_case where id = ${caseId}`; } finally { await sql.end(); }
  },
  mail: async (to, m) => {
    const { GmailSendError, sendGmailMessage } = await import("@/lib/fretgone/gmail-send");
    try {
      await sendGmailMessage({ to: [to], subject: m.subject, text: m.body });
      return true;
    } catch (e) {
      console.warn("open_claim link not sent", e instanceof Error ? e.message.slice(0, 120) : "unknown");
      return e instanceof GmailSendError && e.outcome === "unknown";
    }
  },
};
