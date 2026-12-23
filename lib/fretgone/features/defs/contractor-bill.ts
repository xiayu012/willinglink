import { billToBoard, billToContractor, WHO_ORDERED } from "@/workers/gmail/contractor-bill.mjs";
import { STATE } from "../common";
import { type Answers, checks, choicesOf, type FeatureManifest, SIGN, texts } from "../types";

const toContractor = (a: Answers) => a.sendTo === "contractor";
const parts = (a: Answers) => ({ ...texts(a, "state", "contractor", "amount", "work", "when", "ordered", "cause", "promised", "hoaName", "name", "home"), ...checks(a, "condo", "unsigned", "inside", "others") });

// 协会请来的修理工把账单寄给了业主（2026-12-23，r/HOA cz6psg）。两封信：董事会一封（我们跟进），修理工一封（小区以外的人，不抄送我们）。
// 法条只在“为修公共部位进了家里”时写，28 个辖区，见 unit-access-damage.mjs；其它州不引法条，靠“谁下的单”这个事实。
// 不写各州工程留置权的期限：没查过，只提醒收到留置通知或法院文书别放着。
export const contractorBill: FeatureManifest = {
  id: "contractor-bill",
  pickNote: "When a contractor, plumber or roofer bills the owner for work the association ordered or that was done to find or fix a shared problem (roof, balcony, pipe, wall), or the association says the owner must pay that contractor. Offer it even if the work is long finished. Not when the association itself put the charge on their account (account-dispute), and not to stop work or ask who allowed it (unauthorized-work).",
  title: "A contractor is billing you for work the HOA ordered",
  what: "The association sent a contractor, or the work was done to find a leak or other shared problem, and now the bill has your name on it. One letter asks the board to confirm who ordered the work and to pay it, or to quote the rule that makes it yours. A second asks the contractor to show who ordered it, bill the right party and hold the bill meanwhile.",
  example: "Our HOA sent a roofing company to find a leak from the balcony above my bedroom. They cut out drywall and never fixed it, and now Summit Roofing has billed me $1,800 for the drywall and repainting. I never signed anything with them. The HOA says anything interior is mine. I'm Dana Ruiz, 14 Alder Court, Colorado, Alder Court HOA.",
  audience: "owner",
  card: { group: "money", button: "Send the bill to whoever ordered it", text: "The HOA sent a contractor and the bill came to you? Ask the board to confirm who ordered the work and pay it, and ask the contractor to hold the bill until it is settled." },
  steps: [
    { title: "Ask the board who ordered it", text: "The letter asks for the work order, and for the association to pay the contractor directly or quote the exact rule that makes the cost yours." },
    { title: "Ask the contractor to hold the bill", text: "A separate letter asks for the paperwork showing who ordered the work, a corrected bill, and no late charges, collection or lien while it is disputed. Choose the contractor below to get it." },
    { title: "Do not leave a lien notice or court papers unanswered", text: "These letters do not stop a deadline. If either one arrives, act on it right away." },
  ],
  recipient: "Board and manager (or contractor) emails",
  fields: [
    // 没说州也照样出信，只是不带法条：这件事靠“谁下的单”，不靠州（实测网站连问两遍州，信一直没写出来）。
    { ...STATE, required: false, ask: undefined },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "sendTo", kind: "choice", label: "Who is this letter for?", about: "contractor only when the person wants just the letter to the contractor; otherwise leave out, both letters are written", options: [{ id: "board", label: "The board and the manager" }, { id: "contractor", label: "The contractor" }] },
    { key: "ordered", kind: "choice", label: "Who asked the contractor to do this work?", about: "hoa if the association, board or manager sent or hired them; me only if the person says they asked for this work themselves; unsure otherwise", options: choicesOf(WHO_ORDERED), required: true, ask: "Who sent the contractor, the association or you?" },
    { key: "contractor", kind: "text", exact: true, label: "The contractor's name", about: "the contractor's or company's name, if said" },
    { key: "amount", kind: "text", exact: true, label: "Amount of the bill (e.g. $1,800)", about: "the amount billed, if said" },
    { key: "work", kind: "text", label: "What the bill is for (e.g. drywall and repainting)", about: "what the bill is for, a few words that fit after 'a bill for'" },
    { key: "when", kind: "text", label: "Date of the bill", about: "the date of the bill, if said" },
    { key: "unsigned", kind: "check", label: "I never signed an agreement to pay them.", about: "true only if the person says they never signed or agreed to pay" },
    { key: "inside", kind: "check", label: "They came into my home to find or fix a shared problem, and damaged or opened something inside.", about: "true if the contractor opened or damaged something inside the home (drywall, ceiling, floor) while finding or fixing a problem in the shared part of the building" },
    { key: "cause", kind: "text", long: true, label: "What happened, in a sentence (e.g. They cut out bedroom drywall to trace a leak from the balcony above)", about: "what the work was for and what they did, one or two full sentences in the person's voice, only what they said" },
    { key: "promised", kind: "text", label: "What the association already promised or paid", about: "what the association promised or paid toward this problem, a short phrase, if said" },
    { key: "others", kind: "check", label: "Other homes have had the same problem.", about: "true if the person says other homes had the same problem" },
    ...SIGN,
  ],
  subject: (a) => (toContractor(a) ? "Your bill: who ordered this work" : "Request: who ordered this work and who pays the bill"),
  watch: (a) => !toContractor(a),
  note: (a) => (a.ordered === "me" ? "If you asked for the work yourself, you may owe the contractor even if the association should pay you back. Agree with the contractor on more time instead of ignoring the bill." : null),
  lawSwept: true,
  second: (a) => (toContractor(a) ? null : { title: "To the contractor: hold the bill until it is clear who ordered the work", recipient: "The contractor", subject: "Your bill: who ordered this work", body: billToContractor(parts(a)), watch: false }),
  letter: (a) => (toContractor(a) ? billToContractor(parts(a)) : billToBoard(parts(a))),
};
