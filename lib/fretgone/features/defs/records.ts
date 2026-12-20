import { courtRoute } from "@/lib/fretgone/court-records/states";
import { RECORDS, RECORDS_ANSWERS, recordsNoteFor, recordsRequestLetter } from "@/workers/gmail/records-request.mjs";
import { STATE } from "../common";
import { checks, choicesOf, lists, SIGN, type Answers, type FeatureManifest } from "../types";

// 弗吉尼亚的协会法只管非公寓的协会；公寓业主勾上 condo，信就不引那条法（见 records-request.mjs 的 recordsLawFor）。
const vaCondo = (a: Answers) => a.state === "Virginia" && a.condo === true;
const noteOf = (a: Answers) => (typeof a.state === "string" ? recordsNoteFor(a.state, a.condo === true) : undefined);

// 要文件、要账目。各州条文和信在 records-request.mjs；14 天没回，升级接力给业主下一步（court-records 的各州路线）。
export const records: FeatureManifest = {
  id: "records",
  title: "Get HOA financial records",
  what: "Ask the board and the manager in writing for the records owners may see: one past year's adopted budget on its own, or budget and statements, bank statements and invoices, meeting minutes, contracts, CC&Rs, reserve studies, the evidence behind a warning. It also answers a summary, a refusal, or a board and manager who send you to each other.",
  example: "I'm Priya Raman at 96 Willow Creek Drive in Plano, Texas, and I'm an owner in Willow Creek Estates HOA. On June 10 I asked the association for its 2023 budget, bank statements, and current reserve study, and I want to see the actual numbers behind the $310 monthly dues increase. Please send copies of those financial records to my address.",
  pickNote: "Only when they want to see documents, numbers or proof.",
  audience: "both",
  order: 30,
  card: { group: "money", button: "Ask for the records", text: "Budget, bank statements, invoices, minutes, a contract: ask your HOA in writing, under your state's law." },
  steps: (a) => [
    { title: "Name what you want to see", text: vaCondo(a) ? "Tick the records, or name the exact one, and say why you want them. In a Virginia condominium the letter names the specific records and your reason." : "Tick the records, or name the exact one. If you were given only a summary, or told no, say so and the letter answers it." },
    { title: "Send it to the board and the manager", text: `${noteOf(a)?.includes("certified mail") ? "Your state's law asks for certified mail: send the paper letter as well as the email." : "Both at once, so neither can send you to the other."}` },
    { title: "If nobody answers", text: "Keep the copy to contact@fretgone.com on your email. If no one answers in 14 days we email you the next step for your state." },
  ],
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true only if the person said the home is a condominium or condo unit; keep it when they said so", when: (a) => a.state === "Virginia" },
    { key: "need", kind: "choices", label: "What do you want to see? (nothing ticked means the financial records)", about: "which records the person wants, every one that applies: budget alone when they want only a past year's adopted budget (do not add financial then); ledger when they want to see what was really paid, invoices or bank statements; meetings for meeting minutes in general; minutes for how one decision was made; governing for CC&Rs, bylaws, rules or who is on the board; utilities and openitems only for a board writing to its manager", options: choicesOf(RECORDS) },
    { key: "which", kind: "text", label: "Name the exact record or period (e.g. the 2023 roof contract and its invoices)", about: "the exact document, project, payment or period they want, if they named one; leave out when the ticked records say it all" },
    { key: "purpose", kind: "text", label: "Why you want them (e.g. to check how the dues increase was set)", about: "the owner's own reason for wanting the records, in their words; leave out if they gave none", when: vaCondo },
    { key: "answer", kind: "choice", label: "Have they answered?", about: "what the HOA did with an earlier request: none if they ignored it; summary if they gave only a summary or a typed list; cannot if they refused; inperson if they must come in person; missing if they said the records do not exist or were not kept; passed if board and manager send them to each other. Leave out if they have not asked yet", options: choicesOf(RECORDS_ANSWERS) },
    { key: "asked", kind: "text", label: "When you asked before (e.g. by email on March 3 and May 20)", about: "only when and how they asked for these records before (by email on March 3 and May 20), not what they asked for or what was answered" },
    ...SIGN,
  ],
  subject: (a) => (Array.isArray(a.need) && a.need.includes("utilities") ? "Utility bills and high-use alerts" : Array.isArray(a.need) && a.need.includes("openitems") ? "Our open issues list" : "HOA records request"),
  note: (a) => noteOf(a) ?? null,
  paper: (a) => !!noteOf(a)?.includes("certified mail"),
  letter: (a) => recordsRequestLetter({ ...a, ...lists(a, "need"), ...checks(a, "condo"), court: typeof a.state === "string" && !!courtRoute(a.state) }),
};
