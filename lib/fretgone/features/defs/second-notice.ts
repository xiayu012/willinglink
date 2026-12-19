import { ASKED_HOW, secondNoticeLetter, GOT_WHAT } from "@/workers/gmail/second-notice.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 第二封信：问过了没人理（2026-12-18，先碾后做）。管理公司连电话邮件都不回、要 AI 打电话的另有 owner-request。不引法条。
export const secondNotice: FeatureManifest = {
  id: "second-notice",
  title: "They ignored you: send the second notice",
  what: "You already asked the board or the manager, by email, letter, phone or in person, and got silence, stalling, a vague answer or a bare no: a second written notice that recaps what you asked and when, asks for a dated written answer, the reason and provision if it is no, a place on the next board meeting agenda with the response in the minutes, and a copy to every director.",
  example: "I emailed our HOA board on October 3 asking when they will decide on my request to reserve the clubhouse, and they keep telling me to wait. I want a decision date. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "Choose it only when the person says they already asked and were ignored or put off AND no other tool is made for what they asked about. Requests for records or account statements go to the records tool alone, neighbor noise or nuisance to the neighbor tool alone, repairs and damage to the repair tools alone, even if the person has already asked several times.",
  audience: "owner",
  card: { group: "approvals", button: "Send a second notice", text: "You asked and got silence or stalling? Send a dated follow-up: written answer by a deadline, on the next meeting agenda, copied to every director." },
  steps: [
    { title: "Recap what you asked", text: "The date, how you asked and what came back. A written recap turns a hallway conversation into a record." },
    { title: "Ask for a date, not sympathy", text: "A written answer by a deadline, the reason and the provision if the answer is no." },
    { title: "Make it harder to sit on", text: "It asks for a place on the next board meeting agenda, the response in the minutes and a copy to every director. It cites no law and threatens nothing." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "asked", kind: "text", long: true, label: "What did you ask for?", about: "what the person already asked the board or manager for, short, as a noun phrase", required: true, ask: "What did you already ask them for?" },
    { key: "when", kind: "text", label: "When did you ask (optional)", about: "when the person asked, if said" },
    { key: "how", kind: "choice", label: "How did you ask?", about: "how the person asked", options: choicesOf(ASKED_HOW as Record<string, string>) },
    { key: "got", kind: "choice", label: "What came back?", about: "nothing if no answer; stall if told to wait repeatedly; vague if the answer settles nothing; no if refused without a reason", options: choicesOf(GOT_WHAT as Record<string, string>) },
    { key: "want", kind: "text", label: "What should they do now (optional)", about: "what the person wants done now, starting with a verb, if said" },
    ...SIGN,
  ],
  subject: "Follow-up: my earlier request",
  letter: (a) => secondNoticeLetter({ ...a, how: typeof a.how === "string" ? a.how : "", got: typeof a.got === "string" ? a.got : "" }),
};
