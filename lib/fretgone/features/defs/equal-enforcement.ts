import { equalEnforcementLetter } from "@/workers/gmail/equal-enforcement.mjs";
import { ENFORCEMENT_STATES } from "@/workers/gmail/enforcement-standard.mjs";
import { STATE } from "../common";
import { checks, type FeatureManifest, SIGN, texts } from "../types";

// 被罚的事邻居也在做，却没人管他们（选择性执法）。填了州、且该州写明执行规矩不许任意的，引那一句；不指控任何人，业主从自己的邮箱发。
export const equalEnforcement: FeatureManifest = {
  id: "equal-enforcement",
  title: "The HOA fines you for what others do too",
  what: "Cited for something neighbors do too and nothing happens to them: ask the board in writing for the rule and when it was first enforced, the similar complaints in the last 12 months and what was done, and to hold the fine until it replies.",
  example: "On March 3, 2024, I was fined $150 in Ohio for a fence that is about 2 inches over the height limit, but the houses at 422 and 426 Cedar Hollow Drive have taller fences and have never received a notice. I want the Maple Ridge Estates board to show me the rule, when it was first enforced, and what it did about the similar complaints in the last 12 months, and I am asking it to hold my fine until it answers. My name is Dana Whitfield, 418 Cedar Hollow Drive, Maple Ridge Estates HOA.",
  pickNote: "A further step after fine-dispute when neighbors doing the same thing were not fined.",
  audience: "owner",
  card: { group: "money", button: "Ask for equal enforcement", text: "Cited for something your neighbors do and nothing happens to them? Ask the board in writing for the rule and when it was first enforced, the similar complaints in the last 12 months and what was done, and to hold the fine until it replies. It accuses no one." },
  steps: [
    { title: "Ask how the rule is enforced", text: "The letter asks for the rule and its source, the date it was first enforced, and the complaints and actions about the same issue in the last 12 months (home numbers can be left out)." },
    { title: "Ask to pause the fine", text: "It asks the board to hold any fine or further action until it replies and to enforce the rule the same way for every owner. If your state says a board may not enforce rules arbitrarily, and you pick the state, the letter names that law. It accuses no one." },
    { title: "Keep your own record", text: "Take dated photos of the same issue at other homes from the street." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "cited", kind: "text", label: "What the notice says (e.g. my trash cans being visible)", about: "what the notice or fine is about, short", required: true, ask: "What does the notice say you did wrong?" },
    { key: "uncited", kind: "check", label: "I have not received a notice or fine myself.", about: "I have not received a notice or fine myself." },
    { key: "citedOn", kind: "text", label: "Date of the notice (e.g. December 1)", about: "date of the notice, if said" },
    { key: "others", kind: "text", label: "Where others do the same, if you know (e.g. three houses on Elm Street)", about: "where others do the same, if said" },
    { ...STATE, required: false, ask: undefined, label: "Your state (optional; in a few states the law says a board may not enforce rules arbitrarily)" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit", when: (a) => typeof a.state === "string" && ENFORCEMENT_STATES.includes(a.state) },
    ...SIGN,
  ],
  subject: (a) => (a.uncited === true ? "Request: how this rule is enforced" : "Request: how this rule is enforced, and a hold on this notice"),
  letter: (a) => equalEnforcementLetter({ ...texts(a, "cited", "citedOn", "others", "state", "name", "home", "hoaName"), ...checks(a, "uncited", "condo") }),
};
