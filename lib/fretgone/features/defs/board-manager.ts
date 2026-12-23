import { boardManagerLetter, MANAGER_KINDS } from "@/workers/gmail/board-manager.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 董事会这一侧：写给管理公司（2026-12-18，读董事没办成的帖子发现；车轮先碾后做）。业主对管理公司不满另有 management-company（那封是写给董事会的）。不引法条。
export const boardManager: FeatureManifest = {
  id: "board-manager",
  title: "You are on the board: hold your management company to the contract",
  what: "From a board member to the management company, or to former directors who will not hand over bank access and records. Either the company is not doing the job (unpaid vendors, accounting mistakes, double charges, ignored requests, extra fees): list each failure and ask for a written correction plan, credits and a named contact by a date. Or the board wants to stop an auto-renewing management contract or end it: a dated non-renewal notice that asks the company to confirm the last day of service. Or the contract is ending or the manager quit: a dated turnover list of funds, bank access, financial records, owner roster, contracts, keys and logins, with a final accounting.",
  example: "I'm the president of Oak Hollow HOA. Our management company, Summit Property Management, has left two snow-plow invoices from January unpaid and charged us twice for the pool service in March, and nobody answers our emails. I'm Ana Reyes.",
  pickNote: "Only when the person is on the board (or is the board's officer) and the letter goes to the management company. An owner unhappy with the manager goes to the owner's management company tool; an owner whose manager ignores them goes to the tool that gets the manager to answer.",
  audience: "board",
  card: { group: "board", button: "Write to the manager", text: "On the board and the management company is letting things slide, or the contract is ending and they are slow to hand over funds and records? Put it in writing with a date." },
  steps: (a) => a.kind === "former"
    ? [
        { title: "Send it to each former director", text: "A dated list: bank and card access, logins, records and keys, with nothing to be deleted. It says what the board will do next if they do not hand over." },
        { title: "Go to the bank now", text: "Do not wait for the reply. Take the bank the minutes of the election or removal and ask it to change who can sign and to cancel the old cards." },
        { title: "Then the owners and the court", text: "If the date passes, tell the owners what is missing. A court can order records and property returned. The letter cites no law." },
      ]
    : a.kind === "nonrenew"
    ? [
        { title: "Send it the way the contract says, before the deadline", text: "Find the notice clause first: how many days before the end date, and whether it must go by certified mail or to a particular address. Send it that way too, and keep the proof." },
        { title: "Vote and record it", text: "Have the board approve ending the agreement in a meeting and record it in the minutes, so one director is not acting alone." },
        { title: "Line up what comes next", text: "Choose a new manager or plan self-management, and use the turnover letter as the end date nears." },
      ]
    : a.kind === "handover"
    ? [
        { title: "A dated turnover list", text: "Funds and bank access first, then ledgers, owner accounts, the roster, contracts, insurance, keys and every login held for the association." },
        { title: "A final accounting", text: "The letter asks for an accounting through the last day of service and for no payments without the board's written approval meanwhile." },
        { title: "The contract still governs", text: "It gives ten days or any earlier date the agreement sets. Read the agreement's termination section before sending. It cites no law." },
      ]
    : a.alone === true
    ? [
        { title: "Ask as one director", text: "The letter says the board has not voted and gives no instruction for it. It asks for the papers behind the figures, sent to every director." },
        { title: "Take the answer to the board", text: "Put it on the agenda with the memo to your fellow directors, so that the board decides from the same papers." },
        { title: "Collect bids yourself", text: "You can ask other companies what they would charge without a vote. Only the board can sign. Bring two or three prices to the meeting." },
      ]
    : [
        { title: "List what has not been done", text: "Each failure with its date. Specifics are what a management company answers to." },
        { title: "Ask for a plan, not an apology", text: "A written correction plan with dates, the invoices and credits for wrong charges, the contract section for each service, and one named contact." },
        { title: "Put it on the agenda", text: "The letter says the board will review the reply and the agreement at its next meeting. It cites no law and accuses no one." },
      ],
  recipient: "Management company or former directors' email",
  fields: [
    { key: "kind", kind: "choice", label: "Which is it?", about: "nonrenew if the board wants to stop the management contract renewing or to terminate it; former if former directors or officers have not handed over accounts and records to the new board; handover if the management contract is ending, was terminated or the manager quit and things must be turned over; notice if the company is still the manager but is not doing the job", options: choicesOf(MANAGER_KINDS as Record<string, string>), required: true, ask: "Is the company still your manager, or is the contract ending?" },
    { key: "alone", kind: "check", label: "I am writing for myself; the board has not voted on this.", about: "true if the person is one director and the other directors disagree, defer to the manager or do not answer; the letter then does not speak for the board", when: (a) => a.kind === "notice" },
    { key: "company", kind: "text", exact: true, label: "Who it goes to (the management company, or the former director)", about: "the management company's name, or for former the name of the former director or officer, if said" },
    { key: "problems", kind: "text", long: true, label: "What has not been done, with dates if you have them", about: "what the management company or the former director has failed to do, in full sentences that name who and what (The September report has not been sent.)", when: (a) => a.kind !== "handover" && a.kind !== "nonrenew" },
    { key: "endDate", kind: "text", label: "When the contract ends or renews, or when they left office (optional)", about: "the date the management agreement ends or ended, or the date the former directors left office, if said", when: (a) => a.kind === "handover" || a.kind === "former" || a.kind === "nonrenew" },
    { key: "clause", kind: "text", long: true, exact: true, label: "The contract's notice or renewal clause (paste it, optional)", about: "the text of the management agreement's termination or renewal notice clause, if the person gives it", when: (a) => a.kind === "nonrenew" },
    { key: "successor", kind: "text", label: "Who receives everything (e.g. the new company, or the treasurer)", about: "who should receive the records and funds, such as the new management company, if said", when: (a) => a.kind === "handover" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role on the board such as President or Treasurer, if said" },
  ],
  subject: (a) => (a.kind === "former" ? "From the board: hand over the association's accounts and records" : a.alone === true && a.kind === "notice" ? "A director's question: the papers behind these figures" : "From the board: our management agreement"),
  letter: (a) => boardManagerLetter({ ...a, alone: a.alone === true, kind: typeof a.kind === "string" ? a.kind : "" }),
};
