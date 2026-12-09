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

export function noticeEmail(o: { at: Date; tz: string; meetUrl: string; personalLink: string; support: string }) {
  const when = formatWhen(o.at, o.tz);
  return {
    subject: `Board meeting notice: ${when}`,
    text: [
      "Notice of a meeting of the Board of Directors",
      "",
      `When: ${when}`,
      `Where: online video meeting. Join here: ${o.meetUrl}`,
      "No account is needed. To join by phone instead, open the link: Google Meet shows a dial-in number there when one is available.",
      `Technical help before or during the meeting: ${o.support}`,
      "",
      "Agenda (about 15 minutes):",
      "1. Choose which directors will be authorized signers on the association's bank accounts.",
      "2. Decide whether the management company keeps access to the accounts as the board directs, or loses it.",
      "3. Choose a director to act as secretary and certify the resolution for the bank.",
      "",
      `Your personal page: ${o.personalLink}`,
      "Before the meeting, you can say there whether you are willing to be a signer or the secretary. During the meeting, each director records their vote there by name, which serves as the roll call. We prepare the minutes and the bank papers from those votes.",
      "",
      "What you might say at the meeting, if helpful:",
      "- \"I move that the directors who volunteered become authorized signers on the association's accounts.\"",
      "- \"I second.\"",
      "- Then each director votes on their personal page.",
      "",
      `This notice is sent at least ${NOTICE_DAYS} days before the meeting. If your bylaws require owners to be told about board meetings, please share this notice with them too. The meeting is not recorded; written minutes are prepared from the roll-call votes.`,
    ].join("\n"),
  };
}
