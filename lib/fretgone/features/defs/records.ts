import { courtRoute } from "@/lib/fretgone/court-records/states";
import { tooSmallForAct } from "@/workers/gmail/small-community-exemption.mjs";
import { RECORDS, RECORDS_ANSWERS, CONDO_RECORDS_LAWS, recordsNote, recordsOffList, recordsRequestLetter } from "@/workers/gmail/records-request.mjs";
import { STATE } from "../common";
import { type Answers, choicesOf, lists, SIGN, type FeatureManifest } from "../types";

/** 勾了公寓，或聊天里他自己说了是公寓。 */
const condoOf = (a: Answers) => a.condo === true || a.homeKind === "condo";
const noteOf = (a: Answers) => (typeof a.state === "string" ? recordsNote(a.state, condoOf(a)) : undefined);

/** 户数低于该州业主协会法的门槛。 */
const small = (a: Answers) => typeof a.state === "string" && tooSmallForAct(a.state, a.homes, condoOf(a));

// 要文件、要账目。各州条文和信在 records-request.mjs；14 天没回，升级接力给业主下一步（court-records 的各州路线）。
export const records: FeatureManifest = {
  id: "records",
  // 原名只说财务，网站 AI 不知道它也能要章程和规则：斧头案问了五次，都让用户自己去翻章程，没有一次用它（2026-12-26）。
  title: "Get the HOA's rules, documents and financial records",
  what: "Ask the board and the manager in writing for the records owners may see: the CC&Rs, bylaws and rules, meeting minutes, budget and statements, bank statements and invoices, contracts, reserve studies, the evidence behind a warning. It also answers a summary, a refusal, or a board and manager who send you to each other.",
  example: "I'm Priya Raman at 96 Willow Creek Drive in Plano, Texas, and I'm an owner in Willow Creek Estates HOA. On June 10 I asked the association for its 2023 budget, bank statements, and current reserve study, and I want to see the actual numbers behind the $310 monthly dues increase. Please send copies of those financial records to my address.",
  pickNote: "When they want to see documents, numbers or proof, one contract included, and when an earlier request went unanswered. Also when the answer turns on what their CC&Rs or rules say, or on whether a rule someone enforces is written anywhere, and they do not have the wording: this gets it for them.",
  audience: "both",
  order: 30,
  card: { group: "money", button: "Ask for the records", text: "Budget, bank statements, invoices, minutes, a contract: ask your HOA in writing, under your state's law." },
  steps: (a) => [
    { title: "Name what you want to see", text: "Tick the records, or name the exact one. If you were given only a summary, or told no, say so and the letter answers it." },
    { title: "Send it to the board and the manager", text: `${!small(a) && noteOf(a)?.includes("certified mail") ? "Your state's law asks for certified mail: send the paper letter as well as the email." : "Both at once, so neither can send you to the other."}` },
    { title: "If nobody answers", text: "Keep the copy to contact@fretgone.com on your email. If no one answers in 14 days we email you the next step for your state." },
    { title: "Bring in every home", text: "When the records come, our AI assistant reads them first and emails you what came and what is missing. That email, and the one after 14 days without an answer, has a page ready to ask every home. With no owner list you get one link to pass on. The board can see the count." },
  ],
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit; in many states a condo owner's right to records is in a different law than an HOA owner's", when: (a) => typeof a.state === "string" && a.state in CONDO_RECORDS_LAWS },
    { key: "need", kind: "choices", label: "What do you want to see? (nothing ticked means the financial records)", about: "which records the person wants, every one that applies. If they named one exact record (one year's budget, one contract), put it in which and leave this out: do not add financial, which asks for three years of records they did not ask for. Otherwise: ledger when they want to see what was really paid, invoices or bank statements; meetings for meeting minutes in general; minutes for how one decision was made; governing for CC&Rs, bylaws, rules or who is on the board; utilities and openitems only for a board writing to its manager", options: choicesOf(RECORDS) },
    { key: "which", kind: "text", label: "Name the exact record or period (e.g. the 2023 roof contract and its invoices)", about: "the exact document, project, payment or period they want, if they named one; leave out when the ticked records say it all" },
    { key: "purpose", kind: "text", label: "Why you want them, if you want to say (e.g. to see what the dues increase pays for)", about: "the reason the person gave for wanting the records, in a short phrase that follows 'Why I am asking:'; some states require one. Leave out when they gave none; never invent one. In Virginia the law requires the request to state it: if they gave none, still draft, and ask them for it in the same reply" },
    { key: "answer", kind: "choice", label: "Have they answered?", about: "only if they said they already asked for these records; leave out for a first request, because the letter would then say they were ignored. What the HOA did with that earlier request: none if they ignored it; summary if they gave only a summary or a typed list; cannot if they refused; inperson if they must come in person; missing if they said the records do not exist or were not kept; passed if board and manager send them to each other. Leave out if they have not asked yet", options: choicesOf(RECORDS_ANSWERS) },
    { key: "asked", kind: "text", label: "When you asked before (e.g. by email on March 3 and May 20)", about: "only when and how they asked for these records before (by email on March 3 and May 20), not what they asked for or what was answered" },
    { key: "homes", kind: "text", label: "How many homes are in the community, if it is a small one (e.g. 8)", about: "the number of homes in the community, in digits, only if they said it; count their own home too (7 other houses means 8). In some states very small communities are outside the HOA law" },
    { key: "exempt", kind: "check", label: "They say the association is exempt from the state's HOA law.", about: "true only if the association, its manager or its lawyer says the state's HOA law does not apply to it (too small, or dues too low)" },
    ...SIGN,
  ],
  subject: (a) => (Array.isArray(a.need) && a.need.includes("utilities") ? "Utility bills and high-use alerts" : Array.isArray(a.need) && a.need.includes("openitems") ? "Our open issues list" : "HOA records request"),
  note: (a) => (small(a) ? "A community this small may be outside your state's HOA law, so the letter asks as an owner who pays instead of claiming a right under it." : recordsOffList(String(a.state ?? ""), String(a.which ?? "")) ? "California's law lists which records owners may inspect (Civil Code §§5200–5210), and another owner's application or photos are not on that list. The letter asks for the minutes by right and for the rest only as a request." : noteOf(a) ?? null),
  paper: (a) => !small(a) && !!noteOf(a)?.includes("certified mail"),
  letter: (a) => recordsRequestLetter({ ...a, ...lists(a, "need"), condo: condoOf(a), house: a.homeKind === "hoa", court: typeof a.state === "string" && !!courtRoute(a.state) }),
};
