import { unpaidVendorNote, unpaidWorkLetter } from "@/workers/gmail/unpaid-work.mjs";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

// 给协会干活拿不到钱、支票退票（2026-12-23 读帖 1pgq6oc）。两边的道理和没写的东西见 unpaid-work.mjs。
const facts = (a: Answers) => ({ ...texts(a, "work", "owed", "invoices", "bounced", "asked", "others", "essential", "until", "company", "hoaName", "name", "home"), ...checks(a, "owner") });

export const unpaidWork: FeatureManifest = {
  id: "unpaid-work",
  title: "The association has not paid you for your work",
  what: "For the maintenance person, cleaner, landscaper or other contractor whose invoices to the association are late or whose checks bounced, including an owner who works for the building. One letter to every director lists the invoices, asks for payment that cannot bounce, asks the board to get the statements from its bank itself, and says which safety work goes on until what day. A second note asks the other contractors to write in too.",
  example: "I own a condo in Illinois and I'm also the building's maintenance man through my own company. The management company is almost four months behind and owes me over $2,000. Two of its checks just bounced, and the landscapers have not been paid either. I emailed the board and got no answer. I don't want to leave snow and ice on the walkways because many elderly people live here. Can I stop paying my HOA fees until they pay me?",
  pickNote: "For someone who worked for the association and is owed money, or whose check from it or its manager bounced. Not for an owner who is billed by a contractor (contractor-bill), and not for money the association owes an owner as an owner (account-dispute).",
  audience: "owner",
  card: { group: "money", button: "Ask to be paid for your work", text: "You did work for the association and the check is late, or it bounced? One letter to every director: the invoices, a payment that cannot bounce, and a look at the bank statements." },
  steps: [
    { title: "Write to every director, not only the manager", text: "If the checks come from the management company, the directors may not know. Attach the invoices, and the bank's notice if a check was returned." },
    { title: "Keep paying your own assessments", text: "If you own a home there, that is a separate account. Holding back dues can add late fees and a lien on your home, even while the association owes you." },
    { title: "Give a last day, not a surprise", text: "You can pause work that is not paid. For snow, ice and anything else that could hurt someone, name the day you stop, so the board can bring in someone else. Charge a late fee only if your agreement has one." },
    { title: "Bring in the other contractors", text: "If others are unpaid too, send them the second note. Several unpaid bills at once tell the board to look at the bank account the same day." },
    { title: "If nobody pays", text: "Ask for it on the agenda of the next board meeting. Small claims court takes unpaid invoices; if you work through a corporation, ask the clerk who may appear for it." },
  ],
  recipient: "Every director and the manager",
  fields: [
    { key: "work", kind: "text", label: "The work you did (e.g. cleaning, repairs and snow removal)", about: "the work done for the association, as a noun phrase", required: true, ask: "What work did you do for the association?" },
    { key: "owed", kind: "text", exact: true, label: "Amount past due (e.g. $2,100)", about: "the total past due, as said" },
    { key: "invoices", kind: "text", long: true, label: "Each unpaid invoice, one per line (date and amount)", about: "the unpaid invoices, one per line, with date and amount, only as said" },
    { key: "bounced", kind: "text", long: true, label: "If a check was returned, say so in a sentence (e.g. Two checks the manager sent me last week were returned by the bank)", about: "which checks bounced and when, in one full sentence, only if said" },
    { key: "asked", kind: "text", long: true, label: "Whom you already asked, and what they said", about: "whom they already asked about payment and the answer, in one full sentence, if said" },
    { key: "others", kind: "text", label: "Others who are not paid (e.g. the landscapers have not been paid either)", about: "other contractors who are unpaid, as a short clause, if said" },
    { key: "essential", kind: "text", label: "Safety work you will keep doing for now (e.g. clearing snow and ice from the walkways)", about: "work that keeps people safe and that they are willing to go on doing for a short time, as a phrase starting with an -ing verb, if said" },
    { key: "until", kind: "text", label: "Your last day of work without payment (leave blank for one week from today)", about: "the date they will stop work if unpaid, if said" },
    { key: "owner", kind: "check", label: "I also own a home in this community.", about: "true if they own a home in the same community" },
    { key: "company", kind: "text", exact: true, label: "Your company's name, if you bill through one", about: "the name of their business, if said" },
    ...SIGN,
  ],
  subject: "Unpaid invoices for work at the community",
  second: (a) => ({ title: "To the other contractors: are you unpaid too?", recipient: "The other contractors", subject: "Unpaid invoices at the association we both work for", body: unpaidVendorNote(facts(a)), watch: false }),
  covers: () => [/\b(?:bank|statements?|account)\b/i, /\b(?:invoices?|pay(?:ment|ments|ing)?|paid)\b/i, /\b(?:returned|bounced)\b/i],
  letter: (a) => unpaidWorkLetter(facts(a)),
};
