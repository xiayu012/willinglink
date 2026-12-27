// 打电话这只手（jimmy 2026-12-27）：AI 说清打给谁、问什么或告诉什么；这里只做到“给他自己发一封确认信”。
// 他回 YES 之后的拨打、通话结果接回原对话都在 workers/gmail/phone-call.mjs（规矩也写在那儿的开头）。
// 默认关着（phoneHandOn）：关着时网站 AI 手里根本没有这只手。
import { confirmCallMail, isOfficeLine, newPhoneRef, phoneHandOn, prettyPhone } from "@/workers/gmail/phone-call.mjs";
import { toE164 } from "@/workers/gmail/ai-call.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

export { phoneHandOn };
export const name = "phone_call";
export const tool = {
  type: "function" as const,
  function: {
    name,
    description: "Have our AI assistant phone a business office for this person, to ask them something or tell them something. Only business landlines, never a mobile or home phone. Use a number this person gave. Nothing is dialed until they reply yes to an email we send them.",
    parameters: {
      type: "object",
      properties: {
        who: { type: "string", description: "The office being called." },
        number: { type: "string" },
        kind: { type: "string", enum: ["ask", "tell"] },
        message: { type: "string", description: "One or two sentences to say to them, as spoken on their behalf." },
        their_name: { type: "string" },
        their_email: { type: "string" },
        their_home: { type: "string" },
        state: { type: "string", description: "The US state the office is in." },
      },
      required: ["who", "number", "kind", "message", "their_name", "their_email", "state"],
    },
  },
};

export type Ctx = { key: string; said: string; ip: string; team: boolean };
export type Call = { confirm: string; email: string; who: string; phone: string; kind: "ask" | "tell"; message: string; name: string; home: string; state: string };
export type Deps = {
  check: (phone: string) => Promise<boolean>;
  /** 存下来等他点头（同一个人上一通没点头的作废）。超过当天次数回 false。 */
  save: (call: Call, ctx: Ctx) => Promise<boolean>;
  drop: (ref: string) => Promise<void>;
  mail: (to: string, m: { subject: string; body: string }) => Promise<boolean>;
};

const line = (v: unknown, most: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, most);
const digits = (v: string) => v.replace(/\D/g, "").slice(-10);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
// 这几处时区和电话时段的规矩对不上，不打。
const FAR = ["Guam", "Northern Mariana Islands", "American Samoa", "Puerto Rico", "U.S. Virgin Islands"];

export async function run(args: Record<string, unknown>, ctx: Ctx, deps: Deps = live): Promise<Record<string, unknown>> {
  if (!phoneHandOn()) return { called: false, error: "we cannot place phone calls yet" };
  const by = ctx.key.startsWith("email:") ? ctx.key.slice(6).toLowerCase() : "";
  const who = line(args.who, 120), message = line(args.message, 400), person = line(args.their_name, 100), home = line(args.their_home, 160);
  const email = line(args.their_email, 254).toLowerCase() || by;
  const state = (MEETING_STATES as readonly string[]).find((s) => s.toLowerCase() === line(args.state, 40).toLowerCase()) ?? "";
  const missing = [!who && "who", !args.number && "number", !message && "message", !person && "their_name", !email && "their_email", !state && "state"].filter(Boolean);
  if (missing.length) return { called: false, missing };
  if (FAR.includes(state)) return { called: false, error: `we cannot call ${state}` };
  const phone = toE164(String(args.number));
  if (!phone) return { called: false, error: "that is not a US phone number" };
  if (!(ctx.said.match(/\+?[\d(][\d ().-]{8,}\d/g) ?? []).map(digits).includes(digits(phone))) return { called: false, error: "they never gave this number" };
  if (![...(ctx.said.match(MAIL) ?? []), by].map((x) => x.toLowerCase()).includes(email)) return { called: false, error: `they never gave this address: ${email}` };
  if (!(await deps.check(phone))) return { called: false, error: "we may only call business landlines, and this number does not check out as one, so we cannot call it" };
  const call: Call = { confirm: newPhoneRef(), email, who, phone, kind: args.kind === "tell" ? "tell" : "ask", message, name: person, home, state };
  try {
    if (!(await deps.save(call, ctx))) return { called: false, error: "too many calls today; try again tomorrow" };
    if (!(await deps.mail(email, confirmCallMail(call.confirm, call)))) {
      await deps.drop(call.confirm);
      return { called: false, error: `could not send the confirmation email to ${email}` };
    }
  } catch (e) {
    console.warn("phone_call failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return { called: false, error: "could not save it just now" };
  }
  return { called: false, waiting_for: "their yes, by replying to the email we just sent", emailed: email, to: `${who}, ${prettyPhone(phone)}` };
}

/** 回话里这句由代码写。 */
export function phoneLine(got: Record<string, unknown>[], zh: boolean): string {
  const w = got.find((x) => typeof x.emailed === "string");
  if (!w) return "";
  return zh ? `要打的电话（${w.to}）和要说的话已经发到 ${w.emailed}。您回那封邮件一个词 YES，我们的 AI 助理才打；对方说了什么会回到这里。` : `We emailed ${w.emailed} what our AI assistant would say to ${w.to}. Reply to that email with the single word YES and it calls; nothing is dialed before that, and what they say comes back here.`;
}

const db = async () => await import("@/lib/fretgone/violation/store");
export const live: Deps = {
  check: (phone) => isOfficeLine(phone),
  save: async (call, ctx) => {
    const { withDb, overLimit } = await db();
    return withDb(async (sql) => {
      const most = ctx.team ? 50 : 3;
      if (await overLimit(sql, `phone-call-ip:${ctx.ip}`, most) || await overLimit(sql, `phone-call-from:${call.email}`, most)) return false;
      await sql`update fretgone.funnel_event set ref = 'dropped' where flow = 'phone_call' and step = ${ctx.key} and ref = 'asked'`;
      await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('phone_call', ${ctx.key}, 'asked', ${JSON.stringify(call)})`;
      return true;
    });
  },
  drop: async (ref) => {
    const { withDb } = await db();
    await withDb((sql) => sql`update fretgone.funnel_event set ref = 'dropped' where flow = 'phone_call' and ref = 'asked' and strpos(detail, ${`"confirm":"${ref}"`}) > 0`);
  },
  mail: async (to, m) => {
    const { GmailSendError, sendGmailMessage } = await import("@/lib/fretgone/gmail-send");
    try {
      await sendGmailMessage({ to: [to], subject: m.subject, text: m.body });
      return true;
    } catch (e) {
      console.warn("phone_call confirm not sent", e instanceof Error ? e.message.slice(0, 120) : "unknown");
      return e instanceof GmailSendError && e.outcome === "unknown";
    }
  },
};
