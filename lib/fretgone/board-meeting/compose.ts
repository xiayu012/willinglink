// 邮件正文：只陈述事实和步骤，语气平和，不催促。
import { formatWhen, NOTICE_DAYS } from "./rules";

export function initiatorVerifyEmail(link: string) {
  return {
    subject: "Confirm your HOA board meeting",
    text: [
      "You asked FretGone to set up a short online board meeting so your board can update who can sign on and view the HOA's bank account.",
      "",
      `Confirm here and we will send the meeting notice and link to each director: ${link}`,
      "",
      "If you did not ask for this, you can ignore this email.",
    ].join("\n"),
  };
}

export function noticeEmail(o: { id: string; at: Date; tz: string; meetUrl: string; support: string; pageUrl?: string }) {
  const when = formatWhen(o.at, o.tz);
  return {
    subject: `Board meeting notice: ${when} [FG-BM-${o.id}]`,
    text: [
      "Notice of a meeting of the Board of Directors",
      "",
      `When: ${when}`,
      `Where: online video meeting. Join here: ${o.meetUrl}`,
      o.meetUrl.includes("meet.google.com") ? "No account is needed. To join by phone instead, open the link: Google Meet shows a dial-in number there when one is available." : "No account is needed.",
      `Technical help before or during the meeting: ${o.support}`,
      ...(o.pageUrl ? ["", `Meeting page (who has replied, the votes and the result): ${o.pageUrl}`, "You never need to open it; everything also works by email. The page is deleted 30 days after the meeting."] : []),
      "",
      "Agenda (about 15 minutes):",
      "1. Choose which directors will be authorized signers on the association's bank accounts.",
      "2. Decide whether the management company keeps access to the accounts as the board directs, or loses it.",
      "3. Choose a director to act as secretary and certify the resolution for the bank.",
      "",
      "Before the meeting, please reply to this email with:",
      "Name: Your Full Name",
      "and the word SIGNER if you are willing to be an authorized signer, SECRETARY if you are willing to certify the papers, or NONE.",
      "",
      "At the meeting, FretGone joins as the meeting assistant and keeps the written record. When the meeting starts, each director gets an email and votes by replying YES or NO. That reply is your roll-call vote. We prepare the minutes and the bank papers from those replies and email you the PDF.",
      "",
      "What you might say at the meeting, if helpful:",
      "- \"I move that the directors who volunteered become authorized signers on the association's accounts.\"",
      "- \"I second.\"",
      "- Then each director replies YES or NO to the meeting email.",
      "",
      `This notice is sent at least ${NOTICE_DAYS} days before the meeting. If your bylaws require owners to be told about board meetings, please share this notice with them too. The meeting is not recorded; written minutes are prepared from the roll-call votes.`,
    ].join("\n"),
  };
}
