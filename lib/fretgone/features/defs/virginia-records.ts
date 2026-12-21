import { VA_NEXT, VA_RUNBY, VA_STAGES, virginiaRecordsLetter } from "@/workers/gmail/virginia-records.mjs";
import { type Answers, checks, choicesOf, type FeatureManifest, SIGN } from "../types";

// 弗吉尼亚业主要记录被无视以后的下一步（2026-12-21，网站上一位公寓业主问“除了再发一封还能做什么”）。
// 和 records 的分工：第一封“要记录”的信各州都能发，那个功能管；这个功能只管弗吉尼亚、只管已经发过以后的接力，
// 并且把业主自己常漏掉的一步补上——先走协会自己的投诉程序拿到书面最终决定，州办公室才接得住。
// 州办公室和法院那两步只写在页面步骤里（要带什么、费用、律师费两头都适用的风险），信里引读过原文的查阅权、投诉程序和律师费条文（2026-12-21 补），不写威胁。
const stageOf = (a: Answers) => (typeof a.stage === "string" ? a.stage : "");

export const virginiaRecords: FeatureManifest = {
  id: "virginia-records",
  title: "Virginia: records request ignored",
  what: "For a Virginia owner whose written records request was ignored or came back short. It writes the next letter in order: the written request naming each record and your own purpose, a second letter with a date, or a written complaint under the association's own procedure that asks for a dated decision with reasons. The page shows where the state office and the circuit court come in, and what each one costs you.",
  example: "I own a condo in the Rivermont Place Condominium Association in Richmond, Virginia, and a management company runs it. I sent a written request on October 6 for the board's meeting minutes and the roof contract with its invoices, because I want to see what the board agreed to pay for that roof, and nobody has answered me at all. I'm Dana Whitfield at 2114 Rivermont Place, Unit 3B, and I want to know what to send next.",
  states: ["Virginia"],
  pickNote: "Virginia only, and only once a records request has already gone out and was ignored or came back short. A first request, or any other state, is the records tool.",
  audience: "owner",
  order: 31,
  card: { group: "money", button: "Send the next letter", text: "Virginia: your written records request was ignored? Send the next letter in order, and see what the state office and the circuit court each need from you." },
  steps: (a) => [
    stageOf(a) === "again"
      ? {
          title: "Put it through the association's own complaint procedure",
          text: "This is the step owners skip. The letter is a written complaint under the association's own procedure, and it asks for a decision in writing, dated, with the reasons for it, and for the board to say whether that decision is final.",
        }
      : stageOf(a) === "ignored" || stageOf(a) === "partial"
        ? {
            title: "Say what you asked for and what came back",
            text: "The second letter repeats the same records and the same purpose, says what you did and did not receive, and sets a new date. Keep both letters and the dates on them: everything after this rests on them.",
          }
        : {
            title: "Name the records and say what for",
            text: "Virginia expects an owner to name both the records and the purpose, so write each record on its own line and say, in your own words, what you want to use them for. The letter also asks what copies cost before anyone copies anything, so a bill cannot be sprung on you.",
          },
    {
      title: "Give them a date, and keep the proof",
      text: "The letter asks for an answer by a date that follows who runs the association: sooner when a management company or managing agent runs it, longer when the board runs it itself. Send it to the board and the manager at once, keep your sent copy, and post a paper copy too if delivery could ever be in doubt.",
    },
    {
      title: "If nothing comes back, use the association's complaint procedure",
      text: "A complaint under the association's own procedure is what produces a dated written decision, and the Virginia Common Interest Community Ombudsman only takes up a matter after that decision: on its own form, within 30 days of the decision, for a $25 fee that can be waived for hardship. Ask the board for the procedure and its form, and check the current state form on the office's own site before you file.",
    },
    {
      title: "If you take it to circuit court",
      text: "Have ready: your written request with its date and proof of delivery, the second letter, anything they sent with a note of what was missing, the board's written decision, the copying cost schedule, and a one-page timeline. A court can order the records, and in a case like this the side that wins can be awarded its reasonable attorney fees and costs. That runs both ways, so have a lawyer read the file before you file it.",
    },
  ],
  recipient: "Board and manager emails",
  fields: [
    {
      key: "stage",
      kind: "choice",
      label: "Where does this stand now?",
      about: "what has happened so far: none if they have not asked in writing yet, ignored if a written request got no answer at all, partial if an answer came but records were held back or only a summary arrived, again if they already sent a second letter and still have nothing",
      options: choicesOf(VA_STAGES),
      required: true,
      ask: "Where does this stand now: have you asked in writing yet, did they ignore you, or did they hold records back?",
    },
    {
      key: "records",
      kind: "text",
      long: true,
      label: "The records you want, one on each line",
      about: "each record the person named, one per line, in their own words (the 2023 roof contract and its invoices, the minutes of the March board meeting). Never add a record they did not mention",
      required: true,
      ask: "Which records do you want to see, one by one?",
    },
    {
      key: "purpose",
      kind: "text",
      label: "What you want to use them for",
      about: "the reason the person gave, in a short phrase that follows 'Why I am asking:'. A Virginia request is expected to name it, so ask for it in their own words and never invent one",
      required: true,
      ask: "What do you want to use these records for?",
    },
    {
      key: "condo",
      kind: "choice",
      label: "Is it a condominium?",
      about: "yes if they say condo or condominium, no if they say it is houses, townhomes or a property owners' association; leave out if unclear. A different section of the law applies to each",
      options: choicesOf({ yes: "Yes, a condominium", no: "No, houses, townhomes or another association" }),
    },
    {
      key: "runBy",
      kind: "choice",
      label: "Who runs the association day to day?",
      about: "company if a management company or managing agent runs it, board if the board runs it itself, unsure if they do not know. It only sets the date the letter asks for an answer by",
      options: choicesOf(VA_RUNBY),
    },
    {
      key: "asked",
      kind: "text",
      label: "When and how you asked before (e.g. by email on October 6)",
      about: "only when and how they asked before, in their own words; not what they asked for and not what came back",
      when: (a) => stageOf(a) !== "" && stageOf(a) !== "none",
    },
    {
      key: "current",
      kind: "check",
      label: "I am current on what I owe the association.",
      about: "true only if the person says they are current on assessments; the state office route asks an owner to be in good standing",
    },
    {
      key: "nextStep",
      kind: "choice",
      label: "If they still do not answer, what are you prepared to do? (leave this blank to say nothing)",
      about: "only what the person themselves said they are prepared to do next. Leave it out unless they said so: the letter then states no consequence at all",
      options: choicesOf(VA_NEXT),
    },
    {
      key: "held",
      kind: "text",
      label: "What is still missing from what they sent",
      about: "what was left out of their answer, in the person's own words (the bank statements, the invoices behind the summary)",
      more: true,
      when: (a) => stageOf(a) === "partial" || stageOf(a) === "again",
    },
    {
      key: "noProcedure",
      kind: "check",
      label: "I have never been given the association's complaint procedure.",
      about: "true if the person says they have never been given a complaint procedure or form",
      more: true,
      when: (a) => stageOf(a) === "again",
    },
    ...SIGN,
  ],
  subject: (a) =>
    stageOf(a) === "again"
      ? "Complaint under the association's complaint procedure"
      : stageOf(a) === "ignored" || stageOf(a) === "partial"
        ? "Second request: association records"
        : "Request to examine and copy association records",
  note: (a) =>
    a.nextStep === "court"
      ? "Before you file: in a records case the side that wins can be awarded its reasonable attorney fees and costs, and that runs both ways. It is worth a lawyer reading the file first."
      : stageOf(a) === "again"
        ? "Write down the date the board's written decision reaches you. The window to take it to the state office starts on that date and is short."
        : null,
  letter: (a) => virginiaRecordsLetter({ ...a, condo: a.condo === "yes" ? true : a.condo === "no" ? false : undefined, ...checks(a, "current", "noProcedure") }),
};
