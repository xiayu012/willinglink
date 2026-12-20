import { courtRoute } from "@/lib/fretgone/court-records/states";
import { COMMUNITY_KINDS, RECORDS, RECORDS_ANSWERS, RECORDS_LAWS, recordsRequestLetter } from "@/workers/gmail/records-request.mjs";
import { STATE } from "../common";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 2026-12-20 网站访客：弗吉尼亚公寓不归业主协会那条法管，信里换成公寓业主要写的几件事（目的、具体记录、良好状态），不引条文。
const VA_CONDO_NOTE = "Virginia condominiums are under a different law from other associations, so this letter cites none. It states your purpose and the exact records. The association gets an advance-notice period to prepare them; that is not a delivery deadline.";
const noteOf = (state: unknown, kind?: unknown) =>
  state === "Virginia" && kind === "condo" ? VA_CONDO_NOTE : typeof state === "string" ? (RECORDS_LAWS as Record<string, { note?: string }>)[state]?.note : undefined;

// 要文件、要账目。各州条文和信在 records-request.mjs；14 天没回，升级接力给业主下一步（court-records 的各州路线）。
export const records: FeatureManifest = {
  id: "records",
  title: "Get HOA financial records",
  what: "Ask the board and the manager in writing for the records owners may see: budget and statements, bank statements and invoices, meeting minutes, contracts, CC&Rs, reserve studies, the evidence behind a warning. It also answers a summary, a refusal, or a board and manager who send you to each other.",
  example: "I'm Priya Raman at 96 Willow Creek Drive in Plano, Texas, and I'm an owner in Willow Creek Estates HOA. On June 10 I asked the association for its 2023 budget, bank statements, and current reserve study, and I want to see the actual numbers behind the $310 monthly dues increase. Please send copies of those financial records to my address.",
  pickNote: "Only when they want to see documents, numbers or proof.",
  audience: "both",
  order: 30,
  card: { group: "money", button: "Ask for the records", text: "Budget, bank statements, invoices, minutes, a contract: ask your HOA in writing, under your state's law." },
  steps: (a) => [
    { title: "Name what you want to see", text: "Tick the records, or name the exact one. If you were given only a summary, or told no, say so and the letter answers it." },
    { title: "Send it to the board and the manager", text: `${noteOf(a.state, a.kind)?.includes("certified mail") ? "Your state's law asks for certified mail: send the paper letter as well as the email." : "Both at once, so neither can send you to the other."}` },
    { title: "If nobody answers", text: "Keep the copy to contact@fretgone.com on your email. If no one answers in 14 days we email you the next step for your state." },
  ],
  recipient: "Board and manager emails",
  fields: [
    STATE,
    // 公寓和其它协会常常归不同的法（弗吉尼亚就是）。聊天里说过“condo”“unit owner”就直接填，不再问。
    { key: "kind", kind: "choice", label: "What kind of community is it?", about: "condo if they own a condominium unit or call it a condo; hoa for a homeowners or property owners association; take it from what they already said in the chat, leave out if unknown", options: choicesOf(COMMUNITY_KINDS) },
    { key: "need", kind: "choices", label: "What do you want to see? (nothing ticked means the financial records)", about: "which records the person wants, every one that applies: budget when they want the budget for one year only (then put the year in year, and do not also tick financial); ledger when they want to see what was really paid, invoices or bank statements; meetings for meeting minutes in general; minutes for how one decision was made; governing for CC&Rs, bylaws, rules or who is on the board; utilities and openitems only for a board writing to its manager", options: choicesOf(RECORDS) },
    { key: "which", kind: "text", label: "Name the exact record or period (e.g. the 2023 roof contract and its invoices)", about: "the exact document, project, payment or period they want, if they named one; leave out when the ticked records say it all" },
    { key: "year", kind: "text", label: "Which budget year? (e.g. 2025)", about: "only the budget year they asked for, when they want one year's budget" },
    { key: "purpose", kind: "text", label: "Why you want to see them (e.g. to understand how our dues are spent)", about: "the reason they gave, short, as a phrase starting with to, such as to understand the association's finances and how assessments are used; leave out if they gave none" },
    { key: "answer", kind: "choice", label: "Have they answered?", about: "what the HOA did with an earlier request: none if they ignored it; summary if they gave only a summary or a typed list; cannot if they refused; inperson if they must come in person; missing if they said the records do not exist or were not kept; passed if board and manager send them to each other. Leave out if they have not asked yet", options: choicesOf(RECORDS_ANSWERS) },
    { key: "asked", kind: "text", label: "When you asked before (e.g. by email on March 3 and May 20)", about: "only when and how they asked for these records before (by email on March 3 and May 20), not what they asked for or what was answered" },
    ...SIGN,
  ],
  subject: (a) => (Array.isArray(a.need) && a.need.includes("utilities") ? "Utility bills and high-use alerts" : Array.isArray(a.need) && a.need.includes("openitems") ? "Our open issues list" : "HOA records request"),
  note: (a) => noteOf(a.state, a.kind) ?? null,
  paper: (a) => !!noteOf(a.state, a.kind)?.includes("certified mail"),
  letter: (a) => recordsRequestLetter({ ...a, ...lists(a, "need"), court: typeof a.state === "string" && !!courtRoute(a.state) }),
};
