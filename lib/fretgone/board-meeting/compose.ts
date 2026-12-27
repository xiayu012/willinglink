// 邮件正文：只陈述事实和步骤，语气平和，不催促。
import { formatWhen, NOTICE_DAYS } from "./rules";

export function initiatorVerifyEmail(link: string, o: { id: string; when: string; others: string[] }) {
  return {
    // 主题里的编号让他直接回 YES / STOP（workers/gmail/meeting-yes.mjs）。
    subject: `Confirm your HOA board meeting [FG-MY-${o.id}]`,
    text: [
      "You asked FretGone to set up a short online board meeting so your board can update who can sign on and view the HOA's bank account.",
      "",
      `Meeting time: ${o.when}`,
      `Directors we will write to: ${o.others.join(", ")}`,
      "",
      `Reply YES to this email and we will send the meeting notice and link to each director. Or confirm here: ${link}`,
      "",
      "Reply STOP to drop it. Reply STOP later to cancel the meeting.",
      "",
      "If you did not ask for this, you can ignore this email.",
    ].join("\n"),
  };
}

export function noticeEmail(o: { id: string; at: Date; tz: string; meetUrl: string; support: string; pageUrl?: string; phone?: string }) {
  const when = formatWhen(o.at, o.tz);
  // 只留法律和这件事本身需要的：时间地点、议程、会前要回什么、开会时怎么投票、转告业主。
  return {
    subject: `Board meeting: ${when} [FG-BM-${o.id.slice(0, 8)}]`,
    text: [
      "Board meeting to update who can sign on the association's bank account.",
      "",
      `When: ${when}`,
      `Join: ${o.meetUrl} (no account needed)`,
      ...(o.phone ? [`Or call: ${o.phone}`] : []),
      "",
      o.phone
        ? "You don't run it. An AI host joins, reads the proposal and asks each director yes or no. About 10 minutes. Not recorded."
        : "When the meeting starts, each director gets an email and votes by replying YES or NO. About 10 minutes. Nothing is recorded.",
      "",
      "Agenda",
      "1. Authorized signers on the bank accounts",
      "2. The management company's access to the accounts",
      "3. A secretary to certify the papers for the bank",
      "",
      "Before the meeting, reply with your name and one word: SIGNER, SECRETARY or NONE.",
      "Example: Name: Jane Doe, SIGNER",
      "",
      ...(o.phone ? ["Can't talk during the meeting? Reply YES or NO to the email we send when it starts.", ""] : []),
      "Afterwards everyone gets the bank papers as a PDF.",
      "If your bylaws require telling owners about board meetings, forward this notice to them.",
      ...(o.pageUrl ? ["", `Meeting page (optional): ${o.pageUrl}`] : []),
      `Questions: ${o.support}`,
    ].join("\n"),
  };
}
