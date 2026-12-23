import { ANSWER_STATES, ASKS, answerNote, answerPacket, COURTS, FACTS, HOW_SERVED, PAPERS } from "@/workers/gmail/answer-lawsuit.mjs";
import { type Answers, checks, choicesOf, type FeatureField, type FeatureManifest, lists, texts } from "../types";

/* 注释不用 // 开头：// 会收给网站 AI 读，这些没给 jimmy 看过。
被协会起诉后按期答辩（2026-12-23）。起因 r/HOA 1l498w0：佛州，协会因罚款起诉要拍卖房子，父母不懂英语。
日子、答辩状、给律师的问题在 workers/gmail/answer-lawsuit.mjs；给家人的中文、西语对照在 answer-family.mjs；提醒走 court-date.mjs（编号 answ 开头）。
栏位给 AI 的说明（about）直接用页面上的字；title、what、pickNote 等 jimmy 批了才把 hidden 去掉。 */
type Row = FeatureField extends infer F ? (F extends FeatureField ? Omit<F, "about"> : never) : never;
const field = (f: Row) => ({ ...f, about: f.label }) as FeatureField;
const sued = (a: Answers) => a.papers !== "notice";

export const answerFacts = (a: Answers) => ({
  ...texts(a, "state", "papers", "court", "how", "served", "printedDays", "printedDate", "returnDate", "courtName", "county", "caseNo", "plaintiff", "lawyer", "defendants", "admit", "deny", "unknown", "partly", "story", "language", "home", "phone"),
  ...lists(a, "facts", "asks"),
  ...checks(a, "condo", "mortgage"),
});

export const answerLawsuit: FeatureManifest = {
  id: "answer-lawsuit",
  title: "Answer a lawsuit from your association",
  what: "The association sued you or wants to foreclose. We count the days you have to answer, write the answer from your facts, and list the questions for a lawyer, with a page in Chinese or Spanish for family.",
  hidden: true,
  example: "My parents in Orlando, Florida got a summons on December 14, 2026. Their HOA, Lake Grove, is suing over fines and wants to sell the house. It is paid off. Nobody offered them a hearing and they fixed everything. They do not read English.",
  states: ANSWER_STATES,
  audience: "owner",
  card: { group: "money", button: "Answer the lawsuit", text: "Sued by your HOA, or facing foreclosure? See your last day to answer, get a draft for the court, and find free legal help." },
  steps: [
    { title: "Know your last day", text: "Miss it and the association can win without you being heard. We count it from your papers. The summons and the court clerk control." },
    { title: "Call legal aid now", text: "Send them the page below with photos of every page you got. Some defenses are lost if they are not in the first paper, so ask before you file." },
    { title: "Fill in, sign, file", text: "Go through the complaint one numbered paragraph at a time. Everyone being sued signs for themselves. File it with the clerk and send their lawyer a copy." },
  ],
  recipient: "A lawyer's or legal aid office's email",
  watch: false,
  lawSwept: true,
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "Select your state", states: ANSWER_STATES, required: true, ask: "Which state is the home in?" },
    { ...field({ key: "papers", kind: "choice", label: "What did you get?", options: choicesOf(PAPERS) }), required: true, ask: "Did you get a summons and a complaint from a court, or only a letter or notice?" },
    field({ key: "court", kind: "choice", label: "Which kind of court is on the papers?", options: choicesOf(COURTS), when: sued }),
    field({ key: "how", kind: "choice", label: "How did the papers arrive?", options: choicesOf(HOW_SERVED) }),
    field({ key: "condo", kind: "check", label: "It is a condominium" }),
    field({ key: "mortgage", kind: "check", label: "The home is paid off" }),
    { ...field({ key: "served", kind: "text", exact: true, label: "The day the papers arrived (e.g. December 14, 2026)" }), required: true, ask: "What day did the papers arrive?" },
    field({ key: "printedDays", kind: "text", exact: true, label: "Days to answer, as printed on the summons (e.g. 20)", when: sued }),
    field({ key: "printedDate", kind: "text", exact: true, label: "Or the last day, if one is printed (e.g. January 4, 2027)", when: sued }),
    field({ key: "returnDate", kind: "text", exact: true, label: "The return date on the summons (e.g. January 12, 2027)", when: (a) => sued(a) && a.state === "Connecticut" }),
    field({ key: "defendants", kind: "text", exact: true, label: "Everyone being sued, as printed on the papers" }),
    field({ key: "plaintiff", kind: "text", exact: true, label: "Who is suing, as printed on the papers" }),
    field({ key: "courtName", kind: "text", exact: true, label: "The court's name, as printed on the papers", when: sued }),
    field({ key: "county", kind: "text", exact: true, label: "County" }),
    field({ key: "caseNo", kind: "text", exact: true, label: "Case number", when: sued }),
    field({ key: "lawyer", kind: "text", exact: true, label: "Their lawyer's name and address" }),
    field({ key: "admit", kind: "text", exact: true, label: "Numbered paragraphs that are true (e.g. 1, 2, 4)", when: sued }),
    field({ key: "deny", kind: "text", exact: true, label: "Numbered paragraphs that are not true", when: sued }),
    field({ key: "unknown", kind: "text", exact: true, label: "Numbered paragraphs you cannot know", when: sued }),
    field({ key: "partly", kind: "text", long: true, label: "Paragraphs only partly true, and which part (one per line)", when: sued }),
    field({ key: "facts", kind: "choices", label: "What is true for you?", options: choicesOf(FACTS), when: sued }),
    field({ key: "story", kind: "text", long: true, label: "What happened, with dates (one thing per line)" }),
    field({ key: "asks", kind: "choices", label: "What do you want the court to do?", options: choicesOf(ASKS), when: sued }),
    field({ key: "language", kind: "text", label: "Which language, for the interpreter?", when: (a) => sued(a) && Array.isArray(a.asks) && a.asks.includes("interpreter") }),
    field({ key: "home", kind: "text", exact: true, label: "Address of the people being sued" }),
    field({ key: "phone", kind: "text", exact: true, label: "Their phone number" }),
  ],
  defaults: { asks: ["dismiss"] },
  note: (a) => answerNote(answerFacts(a)),
  subject: (a) => (a.papers === "notice" ? "I need legal help: my association may sell my home" : "I am being sued by my association and need help answering in time"),
  letter: (a) => answerPacket(answerFacts(a)),
};
