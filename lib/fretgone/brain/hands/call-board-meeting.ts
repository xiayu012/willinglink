// 第五只手：开董事会定银行账户谁能签字、谁能查看（原来首页 bank-access 那封让他自己发的草稿）。
// 底下是现成的网页开会接口（app/api/fretgone/board-meeting）：先只给本人发确认信，他回 YES 或点链接之前不联系任何董事；
// 确认后按法定提前量通知各董事，AI 主持表决，秘书认证后出银行要的文件。页面和已有数据都留着。
// 会议议程写死只办这一件事（lib/fretgone/board-meeting/compose.ts），别的事别用这只手。
import { formatWhen, NOTICE_DAYS, validMeetingTime } from "@/lib/fretgone/board-meeting/rules";
import { zonedToUtc } from "@/workers/gmail/board-meeting.mjs";
import { noteBegan } from "../things/began";
import type { Ctx } from "./photo-record";

export const name = "call_board_meeting";
export const tool = {
  type: "function" as const,
  function: {
    name,
    description: "Set up a short online board meeting where the directors vote on who can sign on and view the association's bank account, and get the papers for the bank. Only for that. Only this person gets an email at first; no director is contacted until this person confirms there.",
    parameters: {
      type: "object",
      properties: {
        their_email: { type: "string" },
        directors: { type: "array", items: { type: "string" }, maxItems: 14, description: "The other directors' email addresses." },
        meeting_at: { type: "string", description: "YYYY-MM-DD HH:mm, only if they named a time." },
        time_zone: { type: "string", description: "Where they are, like America/New_York." },
      },
      required: ["their_email", "directors"],
    },
  },
};
/** 挑功能那一步怎么说它（beyond-letter.ts）。 */
export const OFFER = { id: name, what: "For a board: hold a short online board meeting, run by our AI, to change who can sign on and view the bank account, then get the papers for the bank." } as const;
export const NEED = { en: "To set up the meeting, just say so, with your email and the other directors' emails. A time is optional. No director hears from us until you confirm.", zh: "要开这个会的话说一声，附上您的邮箱和其他董事的邮箱；时间可以不说。您确认之前，不会联系任何董事。" };

const line = (v: unknown, most: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, most);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
const zone = (v: unknown) => { const tz = line(v, 60); try { new Intl.DateTimeFormat("en-US", { timeZone: tz || "?" }); return tz; } catch { return "America/Los_Angeles"; } };

/** 他说了时间就照他的；没说取最早合规那阵子的晚上七点（和原来草稿一样：五天后）。 */
function when(said: string, tz: string, now: Date): Date | null {
  if (!said) {
    const [y, mo, d] = new Date(now.getTime() + (NOTICE_DAYS + 1) * 864e5).toLocaleDateString("en-CA", { timeZone: tz }).split("-").map(Number);
    return zonedToUtc(y, mo, d, 19, 0, tz);
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/.exec(said);
  return m ? zonedToUtc(+m[1], +m[2], +m[3], +m[4], +m[5], tz) : null;
}

export type Args = { their_email?: unknown; directors?: unknown; meeting_at?: unknown; time_zone?: unknown };
export type Deps = {
  /** 同一个人、同一批董事，已经有一场没过期的会。 */
  isOpen: (emails: string[]) => Promise<boolean>;
  /** 走网页开会那个接口；不成时返回它给的话。 */
  create: (body: { emails: string; meetingAt: string; tz: string }, ip: string) => Promise<string>;
  now?: Date;
};

export async function callBoardMeeting(args: Args, ctx: Ctx, deps: Deps): Promise<Record<string, unknown>> {
  const by = ctx.key.startsWith("email:") ? ctx.key.slice(6).toLowerCase() : "";
  const email = line(args.their_email, 254).toLowerCase() || by;
  const others = [...new Set((Array.isArray(args.directors) ? args.directors : [args.directors]).map((x) => line(x, 254).toLowerCase()).filter((x) => x && x !== email))];
  const missing = [!email && "their_email", !others.length && "directors"].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  const heard = new Set([...(ctx.said.match(MAIL) ?? []), by].map((x) => x.toLowerCase()));
  const bad = [email, ...others].filter((x) => !heard.has(x));
  if (bad.length) return { sent: false, error: `they never gave this address: ${bad.slice(0, 3).join(", ")}` };
  const tz = zone(args.time_zone), now = deps.now ?? new Date(), at = when(line(args.meeting_at, 30), tz, now);
  if (!at || !validMeetingTime(at, now)) return { sent: false, error: `the meeting must be ${NOTICE_DAYS} to 60 days from today, which is ${now.toLocaleDateString("en-CA", { timeZone: tz })}. Leave meeting_at out if they named no time.` };
  const emails = [email, ...others], about = { sent_to: email, directors: others.length, meeting: formatWhen(at, tz) };
  try {
    if (await deps.isOpen(emails)) return { sent: false, already_open: true, ...about };
    const problem = await deps.create({ emails: emails.join(" "), meetingAt: at.toISOString(), tz }, ctx.ip);
    if (problem) return { sent: false, error: problem.slice(0, 200) };
  } catch {
    return { sent: false, error: "could not set it up just now" };
  }
  return { sent: true, ...about, directors_contacted: "none until they confirm in that email" };
}

export const run = (args: Args, ctx: Ctx) =>
  callBoardMeeting(args, ctx, {
    isOpen: async (emails) => (await import("@/lib/fretgone/board-meeting/store")).hasOpenMeeting(emails),
    create: async (body, ip) => {
      const { POST } = await import("@/app/api/fretgone/board-meeting/route");
      const res = await POST(new Request("https://fretgone.com/api/fretgone/board-meeting", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) }));
      // 刚建的那一场就是这个邮箱名下最新的。
      if (res.ok) await noteBegan(name, await (await import("@/lib/fretgone/board-meeting/store")).latestMeeting(body.emails.split(" ")[0]), ctx.key);
      return res.ok ? "" : String((await res.json().catch(() => null))?.error ?? "could not set it up just now");
    },
  });

/** 这句由代码说：确认信在他邮箱里。 */
export function meetingLine(got: Record<string, unknown>[], zh: boolean): string {
  const m = got.find((x) => typeof x.sent_to === "string" && (x.sent === true || x.already_open === true));
  if (!m) return "";
  if (zh) return `董事会会议准备好了，时间是 ${m.meeting}。请看发到 ${m.sent_to} 的确认信，回一个词 YES（或点信里的链接）；您确认之前，不会联系任何董事（共 ${m.directors} 位）。没看到的话，看一下垃圾邮件箱。`;
  return `The board meeting is ready for ${m.meeting}. We emailed you at ${m.sent_to}: reply YES to that email, or use the link in it; none of the ${m.directors} other director${m.directors === 1 ? " is" : "s are"} contacted before that. If you do not see it, check your spam folder.`;
}
