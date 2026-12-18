import { PET_ISSUES, petRuleLetter } from "@/workers/gmail/home-rules.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 宠物规则纠纷（2026-12-18，车轮先碾后做）。助理动物/情感支持动物走“让改动获批”里的合理便利。没有后台流程，不引法条。
export const petRule: FeatureManifest = {
  id: "pet-rule",
  title: "A problem with the HOA's pet rules",
  what: "A breed, size or number limit, a barking, leash or waste complaint against you, an order to remove your pet, or a pet fee: ask in writing for the exact pet rule and when it was adopted, the complaint and evidence, whether pets already there may stay, and say what you propose so your pet can stay.",
  example: "Our HOA says my dog Biscuit, a 70 pound Labrador, is over the 50 pound weight limit and must go, but he has lived here since 2019 and I think the limit was added later. I will keep him leashed in all common areas. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "For an ordinary pet under the association's pet rules. When the animal is an assistance or emotional support animal needed because of a disability, use the approval tool with its accommodation option instead. A neighbor's pet bothering the person goes to the neighbor rules tool.",
  audience: "owner",
  card: { group: "approvals", button: "Answer about your pet", text: "A breed or size limit, a barking complaint, or told to remove your pet? Ask for the exact rule, when it was adopted, the evidence, and whether pets already there may stay." },
  steps: [
    { title: "Ask when the rule was adopted", text: "Many pet limits came after the pet did. The letter asks for the rule, its date, and whether pets already living there may stay." },
    { title: "Ask for the complaint and evidence", text: "For a complaint or a removal demand, it asks what was reported, when, and by whom in general terms." },
    { title: "Offer something", text: "Say what you will do: leash, training, cleanup, registration. The letter asks for no fine or removal until they answer. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "issue", kind: "choice", label: "What is the problem?", about: "limit if a breed, size or number limit; complaint if a barking, leash or waste complaint against the person; remove if told to remove the pet; fee if a pet fee or registration demand", options: choicesOf(PET_ISSUES as Record<string, string>) },
    { key: "pet", kind: "text", label: "Your pet (e.g. Biscuit, a 70 pound Labrador)", about: "the person's pet: name, kind, size, short", required: true, ask: "Tell me about your pet: what kind and how big?" },
    { key: "since", kind: "text", label: "Living here since (optional, e.g. 2019)", about: "since when the pet has lived there, if said" },
    { key: "offer", kind: "text", label: "What you propose (optional)", about: "what the person offers to do so the pet can stay, if said" },
    ...SIGN,
  ],
  subject: "Request: the pet rule applied to my household",
  letter: (a) => petRuleLetter({ ...a, issue: typeof a.issue === "string" ? a.issue : "" }),
};
