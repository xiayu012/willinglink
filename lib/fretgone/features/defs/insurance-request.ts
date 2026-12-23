import { INSURANCE_WORRIES, insuranceRequestLetter } from "@/workers/gmail/insurance-request.mjs";
import { STATE } from "../common";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 想看清协会的总保险单：保了什么、自负额怎么摊、单元里面保不保、续保和取消的通知。业主从自己的邮箱发。
// 2026-12-23（1hq3vh6）：断过保没人说、快断保、只赔折旧价这三种引本州法律（insurance-lapse.mjs，56 个辖区查过）；其余仍不引，也不问州。
export const insuranceRequest: FeatureManifest = {
  id: "insurance-request",
  title: "Understand the HOA's insurance",
  what: "Dues or assessments jumped because of insurance, or you cannot tell what the association's policy covers: ask the board in writing for the master policy's declarations page, the deductible rules, whether it covers the inside of your unit, the renewal and any cancellation notice. If the policy lapsed and nobody told owners, or it pays only a depreciated amount that lenders refuse, it asks for the dates, a notice to every owner and the insurance agent's written path back to full coverage, and cites your state's law where we have read one. Also when your mortgage company wants proof of the association's master or flood policy, or your own insurer needs the association's papers for a loss assessment claim.",
  example: "Our HOA's insurance share of the dues went from $85 to $140 a month this year and I cannot tell from our documents whether the master policy covers the inside of my condo or how the deductible is split. The policy renews on March 1. I'm Priya Nair, 22 Birchwood Lane Unit 4, Birchwood Condominium Association, in Illinois.",
  pickNote: "Only when the person's own question is about the association's insurance policy, its cost or what it covers. Never as an add-on to a leak, damage or repair problem, and not for the owner's own insurance claim, except the papers a loss assessment claim needs from the association. If they suspect an insurance agent or broker misled the board or hid a commission, also tell them every state has an insurance department that licenses agents and takes consumer complaints (California: Department of Insurance, insurance.ca.gov); it is a separate step from asking the board. Tick lapse only when they fear a coming lapse; tick lapsed when it already lapsed, was cancelled or was cut back; tick cashvalue when it pays only actual cash value or is not replacement cost. When a sale or loan has already failed over it, resale-docs goes to every owner and comes first.",
  audience: "owner",
  card: { group: "money", button: "Ask to see the insurance" },
  steps: [
    { title: "Ask for the policy itself", text: "The letter asks for the declarations page and certificate of the master policy, the limits and deductibles, and how the deductible is divided among owners." },
    { title: "Ask what covers the inside of your unit", text: "It asks in plain words whether the policy covers interiors or only the building as built, and the limit of any loss assessment coverage. Then you can tell your own insurer what to cover." },
    { title: "Ask about renewal", text: "It asks for the renewal date, the premium before and after, and any notice of cancellation or non-renewal." },
    { title: "It lapsed, or lenders refuse it?", text: "The letter asks for the dates without coverage, a notice to every owner, and the insurance agent's written list of who declined, why, and when full replacement cost coverage can start. Where your state's law requires a notice or an amount of coverage, it says so." },
    { title: "Only need papers for your lender or insurer?", text: "Tick just that one and the letter becomes short: proof of the master and flood policies for your mortgage company, or the statement, minutes and claim details your own insurer needs." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "worries", kind: "choices", label: "What worries you (tick all that apply)", about: "what the person is worried about regarding the association's insurance; lender when their mortgage company asks for proof of it; ownclaim when their own insurer needs papers about a special assessment; only the ones that fit", options: choicesOf(INSURANCE_WORRIES as Record<string, string>) },
    { ...STATE, about: "US state of the home, full name; only needed when the policy lapsed, may lapse or pays only actual cash value", when: (a) => Array.isArray(a.worries) && a.worries.some((w) => ["lapse", "lapsed", "cashvalue"].includes(String(w))) },
    { key: "lender", kind: "text", label: "Your mortgage company (optional)", about: "the name of the mortgage company, only if said; never a loan number", when: (a) => Array.isArray(a.worries) && a.worries.includes("lender") },
    { key: "needBy", kind: "text", label: "When they need it by (e.g. January 15)", about: "the date the mortgage company or insurer needs the papers by, if said", when: (a) => Array.isArray(a.worries) && (a.worries.includes("lender") || a.worries.includes("ownclaim")) },
    { key: "renewal", kind: "text", label: "When the policy renews, if you know (e.g. March 1)", about: "when the association's insurance policy renews, if said" },
    { key: "premium", kind: "text", label: "The new premium or your new share, if you know (e.g. $140 a month)", about: "the new premium or the owner's new insurance share, if said" },
    ...SIGN,
  ],
  subject: "Request: the association's insurance policy and coverage",
  letter: (a) => insuranceRequestLetter({ ...a, ...lists(a, "worries") }),
};
