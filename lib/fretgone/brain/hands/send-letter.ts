// 第二只手：替他寄一封信，然后盯回复（jimmy 2026-12-27：几只手代替一页页功能，AI 自己拿起来用）。
// 这里只做到“给他自己发一封确认信”；他回 YES 之后的寄出、回信、到期都在收信程序（workers/gmail/hand-letter.mjs、escalation.mjs）。
// 规矩：地址必须是他自己打过的；信里不能有没填的空；不做法院答辩（jimmy 2026-12-23）；一个 YES 只寄一封。
// 还没接到网站 AI 上（电脑串接）。
import { confirmMail, newHandRef } from "@/workers/gmail/hand-letter.mjs";
import { linesInLetter } from "../check-list";
import { isPleading, letterWatch, MOST_LETTER } from "../own-letter";

// 给模型读的工具说明：jimmy 2026-12-27 看过并同意的原文。
export const DESCRIPTION = "Send this letter by email for this person and watch for the reply. Give who it goes to, their email, the subject and the full text. A reply, or an answer date that passes, comes back to this matter. Nothing goes out until this person says yes.";

export const TOOL = {
  name: "send_letter",
  description: DESCRIPTION,
  parameters: {
    type: "object",
    properties: {
      to: { type: "array", items: { type: "string" }, maxItems: 5 },
      subject: { type: "string" },
      letter: { type: "string" },
      their_name: { type: "string" },
      their_email: { type: "string" },
    },
    required: ["to", "subject", "letter", "their_name", "their_email"],
  },
} as const;

/** case：跟进的信留在原来那个案子里；cid：是哪段对话写的；above：确认信里放在信上面的话。 */
export type Ctx = { key: string; said: string; ip: string; team: boolean; case?: string; cid?: string; above?: string; /** 把关列出的、他没告诉过我们的句子；unchecked：这次没核对成。 */ check?: string[]; removed?: string[]; unchecked?: boolean; /** 写信时填的收信人是谁：认是不是小区以外的人。 */ who?: string; /** 是对话里的哪一封。 */ letter?: string; /** 他在框里改过：一个字不添。 */ exact?: boolean };
export type Draft = { key: string; name: string; email: string; to: string[]; subject: string; letter: string; outside: boolean; case?: string; cid?: string; /** 对话里的哪一封（那次 write_letter 的编号）。 */ lid?: string };
export type Deps = {
  /** 存草稿（这封信还没点头的旧草稿作废）。超过当天次数回 false。 */
  save: (ref: string, draft: Draft, ctx: Ctx) => Promise<boolean>;
  drop: (ref: string) => Promise<void>;
  /** 给本人发确认信。明确没发出去回 false。 */
  mail: (to: string, m: { subject: string; body: string }) => Promise<boolean>;
};

const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
const line = (v: unknown, most: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, most);

export async function run(args: Record<string, unknown>, ctx: Ctx, deps: Deps = live): Promise<Record<string, unknown>> {
  const name = line(args.their_name, 100), email = line(args.their_email, 254).toLowerCase();
  const subject = line(args.subject, 140).replace(/\s*\[FG-[^\]]*\]/gi, "");
  let letter = String(args.letter ?? "").replace(/\r\n?/g, "\n").trim();
  const to = [...new Set((Array.isArray(args.to) ? args.to : [args.to]).map((x) => line(x, 254).toLowerCase()).filter(Boolean))];
  const missing = [!to.length && "to", !subject && "subject", letter.length < 40 && "letter", !name && "their_name", !email && "their_email"].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  if (to.length > 5) return { sent: false, error: "one letter goes to at most five addresses" };
  if (letter.length > MOST_LETTER) return { sent: false, error: "the letter is too long to send" };
  const blank = /\[[^\]\n]{1,60}\]|_{4,}/.exec(`${subject}\n${letter}`)?.[0];
  if (blank) return { sent: false, error: `the letter still has a blank: ${blank}` };
  // 董事填表的链接只在他从自己邮箱发、抄送我们时才有用（收信程序不处理我们发出去的信）。
  if (/fretgone\.com\/board\//i.test(letter)) return { sent: false, error: "that form link only works when they send it from their own email, on the emergency repairs page" };
  if (isPleading(`Subject: ${subject}\n${letter}`)) return { sent: false, error: "we do not send court papers" };
  const heard = new Set((ctx.said.match(MAIL) ?? []).map((x) => x.toLowerCase()));
  // 邮件渠道的键就是核验过的寄件地址。
  if (ctx.key.startsWith("email:")) heard.add(ctx.key.slice(6).toLowerCase());
  const bad = [email, ...to].filter((x) => !heard.has(x) || x.match(MAIL)?.[0] !== x);
  if (bad.length) return { sent: false, error: `they never gave this address: ${[...new Set(bad)].slice(0, 3).join(", ")}` };
  if (to.includes(email)) return { sent: false, error: "that is their own address" };
  if ([email, ...to].some((x) => x.endsWith("@fretgone.com"))) return { sent: false, error: "that is our own address" };
  if (!ctx.exact && !letter.toLowerCase().includes(name.toLowerCase())) letter = `${letter}\n\n${name}`;
  const draft: Draft = { key: ctx.key, name, email, to, subject, letter, outside: letterWatch(letter, undefined, undefined, ctx.who) !== true, ...(ctx.case ? { case: ctx.case } : {}), ...(ctx.cid ? { cid: ctx.cid } : {}), ...(ctx.letter ? { lid: ctx.letter } : {}) };
  const ref = newHandRef();
  try {
    if (!(await deps.save(ref, draft, ctx))) return { sent: false, error: "too many letters today; try again tomorrow" };
    if (!(await deps.mail(email, confirmMail(ref, draft, ctx.above, linesInLetter(ctx.check ?? [], letter), ctx.unchecked, ctx.removed)))) {
      await deps.drop(ref);
      return { sent: false, error: `could not send the confirmation email to ${email}` };
    }
  } catch (e) {
    console.warn("send_letter failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return { sent: false, error: "could not save it just now" };
  }
  return { sent: false, waiting_for: `${name}'s yes; the email we just sent to ${email} says how to give it`, sent_to: email, to };
}

/** 新的这封顶掉哪些还没点头的旧草稿：同一封改过又寄的、同一个案子里的上一封。另一封信的不动，他两封都能回 YES（2026-12-28）。 */
export function replaces(old: Draft, now: Draft): boolean {
  if (now.case && old.case === now.case) return true;
  const same = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();
  return Boolean(now.lid && old.lid === now.lid) || (old.subject.toLowerCase() === now.subject.toLowerCase() && same(old.to, now.to));
}

// 库和发信用到时才装（它们带 server-only），测试换成假的。
const db = async () => (await import("@/lib/fretgone/violation/store"));
export const live: Deps = {
  save: async (ref, draft, ctx) => {
    const { withDb, overLimit } = await db();
    return withDb(async (sql) => {
      const most = ctx.team ? 50 : 5;
      if (await overLimit(sql, `hand-letter-ip:${ctx.ip}`, most) || await overLimit(sql, `hand-letter-from:${draft.email}`, most)) return false;
      const mine = `"key":${JSON.stringify(draft.key)},`;
      // 同一段对话里改过字、补了空格又寄给同样的人：还是那一件事，留在原案子里。
      if (!draft.case && draft.cid) {
        const rows = await sql`select detail from fretgone.funnel_event where flow = 'hand_letter' and step = 'sent' and strpos(detail, ${mine}) > 0 and strpos(detail, ${`"cid":${JSON.stringify(draft.cid)}`}) > 0 order by id desc limit 5`;
        const same = rows.map((r) => JSON.parse(String(r.detail)) as Draft).find((d) => d.email === draft.email && [...d.to].sort().join() === [...draft.to].sort().join());
        if (same?.case) draft.case = same.case;
      }
      const open = await sql`select id::int as id, detail from fretgone.funnel_event where flow = 'hand_letter' and step = 'draft' and strpos(detail, ${mine}) > 0 order by id desc limit 50`;
      const old = open.filter((r) => replaces(JSON.parse(String(r.detail)) as Draft, draft)).map((r) => Number(r.id));
      if (old.length) await sql`update fretgone.funnel_event set step = 'dropped' where id = any(${old}) and step = 'draft'`;
      await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('hand_letter', 'draft', ${ref}, ${JSON.stringify(draft)})`;
      return true;
    });
  },
  drop: async (ref) => {
    const { withDb } = await db();
    await withDb((sql) => sql`delete from fretgone.funnel_event where flow = 'hand_letter' and ref = ${ref} and step = 'draft'`);
  },
  mail: async (to, m) => {
    const { GmailSendError, sendGmailMessage } = await import("@/lib/fretgone/gmail-send");
    try {
      await sendGmailMessage({ to: [to], subject: m.subject, text: m.body });
      return true;
    } catch (e) {
      console.warn("send_letter confirm not sent", e instanceof Error ? e.message.slice(0, 120) : "unknown");
      return e instanceof GmailSendError && e.outcome === "unknown";
    }
  },
};
