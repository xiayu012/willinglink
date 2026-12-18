import { INSURANCE_WORRIES, insuranceRequestLetter } from "@/workers/gmail/insurance-request.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 想看清协会的总保险单：保了什么、自负额怎么摊、单元里面保不保、续保和取消的通知。不引法条，业主从自己的邮箱发。
export const insuranceRequest: FeatureManifest = {
  id: "insurance-request",
  title: "Understand the HOA's insurance",
  what: "Dues or assessments jumped because of insurance, or you cannot tell what the association's policy covers: ask the board in writing for the master policy's declarations page, the deductible rules, whether it covers the inside of your unit, the renewal and any cancellation notice.",
  example: "Our HOA's insurance share of the dues went from $85 to $140 a month this year and I cannot tell from our documents whether the master policy covers the inside of my condo or how the deductible is split. The policy renews on March 1. I'm Priya Nair, 22 Birchwood Lane Unit 4, Birchwood Condominium Association, in Illinois.",
  pickNote: "Only when the person's own question is about the association's insurance policy, its cost or what it covers. Never as an add-on to a leak, damage or repair problem, and not for the owner's own insurance claim.",
  audience: "owner",
  card: { group: "money", button: "Ask to see the insurance" },
  steps: [
    { title: "Ask for the policy itself", text: "The letter asks for the declarations page and certificate of the master policy, the limits and deductibles, and how the deductible is divided among owners." },
    { title: "Ask what covers the inside of your unit", text: "It asks in plain words whether the policy covers interiors or only the building as built, and the limit of any loss assessment coverage. Then you can tell your own insurer what to cover." },
    { title: "Ask about renewal", text: "It asks for the renewal date, the premium before and after, and any notice of cancellation or non-renewal. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "worries", kind: "choices", label: "What worries you (tick all that apply)", about: "what the person is worried about regarding the association's insurance", options: choicesOf(INSURANCE_WORRIES as Record<string, string>) },
    { key: "renewal", kind: "text", label: "When the policy renews, if you know (e.g. March 1)", about: "when the association's insurance policy renews, if said" },
    { key: "premium", kind: "text", label: "The new premium or your new share, if you know (e.g. $140 a month)", about: "the new premium or the owner's new insurance share, if said" },
    ...SIGN,
  ],
  subject: "Request: the association's insurance policy and coverage",
  letter: (a) => insuranceRequestLetter({ ...a, ...lists(a, "worries") }),
};
