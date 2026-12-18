import { ANSWER_KINDS, writtenAnswerLetter } from "@/workers/gmail/written-answer.mjs";
import { checks, choicesOf, SIGN, type FeatureManifest } from "../types";

// 请董事会把答复写下来（2026-12-18，车轮找到的最大一类缺口）：规则什么意思、适不适用于我、归谁管、做之前能不能做。
// 没有后台流程，不引法条；业主从自己的邮箱发出。
export const writtenAnswer: FeatureManifest = {
  id: "written-answer",
  title: "Get the HOA's answer in writing",
  what: "Not sure what a rule means, whether it applies to you, who is responsible, or whether something is allowed before you do it, and you only get verbal or conflicting answers: ask the board and manager to answer in writing, point to the exact provision, and hold any fine until they do.",
  example: "The manager told me by phone that the cleanliness rule covers spider webs on my porch, but a board member said it does not, and I cannot find it in the rules. I want the board's answer in writing and no fine until they answer. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "A last choice. Pick it only when no other tool in this list covers the subject: street parking, towing, rentals, fines and warnings, uneven enforcement, records, repairs, approvals, bills and neighbors each have their own tool, and that tool comes first and alone. Never add this one next to another tool. Use it when the person simply needs the association's own reading of a rule, or who is responsible, and nothing more specific fits.",
  audience: "owner",
  card: { group: "approvals", button: "Ask for a written answer", text: "Verbal answers, or two people telling you two different things? Ask the board to answer in writing and point to the exact rule, so you can rely on it." },
  steps: [
    { title: "Ask one clear question", text: "Say what you need to know: what the rule means, whether it applies to you, who is responsible, or whether you may do something." },
    { title: "Ask for the provision", text: "The letter asks for the answer, the exact document and section it relies on, and whether the board or the manager is answering." },
    { title: "Keep the reply", text: "A written answer is something you can rely on later. The letter cites no law and accuses no one." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "kind", kind: "choice", label: "What do you need to know?", about: "meaning if the person asks what a rule means; applies if whether a rule applies to their situation; responsible if who must do or pay for something; allowed if whether they may do something they have not done yet", options: choicesOf(ANSWER_KINDS as Record<string, string>) },
    { key: "question", kind: "text", long: true, label: "Your question, in one or two sentences", about: "the person's question to the association, in their own words", required: true, ask: "What exactly do you want the board to answer?" },
    { key: "told", kind: "text", label: "What you have been told so far, and by whom (optional)", about: "what the person was already told about this and by whom, if said" },
    { key: "hold", kind: "check", label: "Ask them not to fine me until they answer.", about: "true if the person fears a fine or wants no action until the association answers" },
    ...SIGN,
  ],
  subject: "Request: a written answer from the association",
  letter: (a) => writtenAnswerLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "", ...checks(a, "hold") }),
};
