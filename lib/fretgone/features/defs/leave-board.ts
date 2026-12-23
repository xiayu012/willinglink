import { contactsNote, HOLDING, HOW_LEAVING, leaveBoardLetter, STAY } from "@/workers/gmail/leave-board.mjs";
import { type Answers, choicesOf, lists, SIGN, type FeatureManifest, texts } from "../types";

/* 2026-12-23（读帖 1d76g19）：离开董事会的人主动交接。为什么这么写见 workers/gmail/leave-board.mjs。
 * 没回音时的跟进信（请列入下次公开会议、发给每位董事）用在这里正合适，所以留着。 */
const facts = (a: Answers) => ({ ...texts(a, "how", "role", "lastDay", "projects", "decided", "missing", "stay", "contact", "hoaName", "name", "home"), ...lists(a, "holding") });

export const leaveBoard: FeatureManifest = {
  id: "leave-board",
  title: "Leaving the board: hand over your work",
  what: "For a director or officer who was not re-elected, whose term ended or who is resigning. One letter to the board lists the open work, what the board already decided and what the person still holds. It asks who takes over, to be taken off the bank accounts, and for a written answer. It can offer to stay on as an officer or help on a committee. A second short note tells the bookkeeper and vendors who to contact now.",
  example: "I was Treasurer of our HOA for the last three months and was not re-elected on December 10, so I am only an alternate now. Open work: written contracts for every vendor, and rebuilding the books with the new bookkeeping service. The board voted that checks are signed only against approved invoices. I still have bank access and digital records. The old bookkeeping files were on a stolen laptop. I would keep doing the job if the board appoints me. Dana Fox, Oak Hollow HOA.",
  pickNote: "When a director, officer or committee member lost an election, reached the end of a term or wants to resign, and asks what to do with open projects, bank access, records or passwords, or whether they can keep helping. Not when former directors refuse to hand over (board-manager), and not to dispute the election (petition or records).",
  audience: "board",
  card: { group: "board", button: "Hand over my board work", text: "Not re-elected, or resigning? One letter lists your open work and what you still hold, asks who takes over, and gets your name off the bank accounts." },
  steps: [
    { title: "Send it now", text: "Do not wait for the next meeting. Until someone takes over, you have work but no authority, and your name may still be on the bank account." },
    { title: "Hand things over against a list", text: "Meet the person the board names. Both of you sign and date a list of every record, key, card and login. Keep a copy." },
    { title: "Want to keep going?", text: "Owners elect directors, and the board usually appoints the Treasurer and Secretary. Read the officers section of the bylaws: if it does not say the officer must be a director, the board can vote to appoint you." },
    { title: "You are still an owner", text: "An owner can usually still ask for the financial records and speak at open meetings. To add a new rule or keep an old one, use Get your proposal on the board's agenda." },
  ],
  recipient: "Board email",
  fields: [
    { key: "how", kind: "choice", label: "How are you leaving?", about: "How are you leaving?", options: choicesOf(HOW_LEAVING as Record<string, string>) },
    { key: "role", kind: "text", label: "Your position (e.g. Treasurer)", about: "Your position (e.g. Treasurer)" },
    { key: "lastDay", kind: "text", label: "Your last day (e.g. December 10, 2026)", about: "Your last day (e.g. December 10, 2026)" },
    { key: "projects", kind: "text", long: true, label: "Open work, one per line: what it is, who is on it, the next step", about: "Open work, one per line: what it is, who is on it, the next step" },
    { key: "decided", kind: "text", long: true, label: "What the board already voted for that should keep going, one per line", about: "What the board already voted for that should keep going, one per line" },
    { key: "holding", kind: "choices", label: "What do you still have?", about: "What do you still have?", options: choicesOf(HOLDING as Record<string, string>) },
    { key: "missing", kind: "text", long: true, label: "Anything that is lost or that you never received (optional)", about: "Anything that is lost or that you never received (optional)" },
    { key: "stay", kind: "choice", label: "Do you want to keep helping?", about: "Do you want to keep helping?", options: choicesOf(STAY as Record<string, string>) },
    { key: "contact", kind: "text", exact: true, label: "Who the bookkeeper and vendors should write to now (optional)", about: "Who the bookkeeper and vendors should write to now (optional)" },
    ...SIGN,
  ],
  defaults: { how: "ended", stay: "no" },
  subject: (a) => (a.how === "resign" ? "My resignation and handover" : "Handover of my board work"),
  /* 编号的三条是请董事会办的事，再接别的追问就乱了。 */
  noAsks: true,
  second: (a) => ({ title: "To the bookkeeper and vendors with open work", recipient: "The bookkeeper and vendors", subject: "A new contact for our association", body: contactsNote(facts(a)), watch: false }),
  letter: (a) => leaveBoardLetter(facts(a)),
};
