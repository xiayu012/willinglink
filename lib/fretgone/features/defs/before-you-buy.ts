import { BUY_STAGES, beforeYouBuyLetter, buyerAgentLetter } from "@/workers/gmail/before-you-buy.mjs";
import { checks, choicesOf, SIGN, texts, type FeatureManifest } from "../types";

// 买房之前先让协会书面答复（2026-12-23，r/HOA 1e6mkde：德州新房，三条狗、规定最多两条；经纪人说“不严”）。
// 原有功能都从“已经是业主”写起：exception-request 是业主求通融，change-request 是业主改房子，网站 AI 只好叫人成交后再问，时机反了。
// 签字前买方最有分量，卖方、开发商和经纪人都想成交，愿意帮着催，所以同一封信也请他们转交。
// 不引法条：买方在各州能要到哪些文件没有逐州读过。
export const beforeYouBuy: FeatureManifest = {
  id: "before-you-buy",
  title: "Get the HOA's answers before you buy",
  what: "You are thinking of buying a home in an HOA, or are under contract, and are not sure its rules let you live the way you do: your pets, a work van, a fence, renting it out, a home business. Or the association's papers worry you: low or shrinking reserves, an old reserve study, special assessments. One letter asks the association to answer each point in writing, and to give any approval you need, before you are committed. If money is the worry, it asks about the reserves, past and coming assessments, big repairs and lawsuits, and a second letter asks your agent to extend your date to cancel.",
  example: "We're about to make an offer on a new house at 14 Heron Bend in Katy, Texas. The HOA allows two dogs unless it approves more, and we have three small ones. The agent says nobody checks. I'm Luis Ortega, Heron Bend HOA.",
  pickNote: "For someone who has not closed yet and worries whether the HOA's rules fit their life, including when an agent or seller says the rules are not enforced, or who worries about the association's reserves or finances (then use this instead of records or reserve-study, which are for owners). Use this instead of exception-request, pet-rule or change-request until they own the home. Not for a seller who needs documents (resale-docs) or someone who already closed.",
  audience: "owner",
  card: { group: "approvals", button: "Ask before you buy", text: "Worried the HOA won't allow your dogs, your van or your plans? Get its answer, and any approval you need, in writing before you buy. Low reserves or special assessments in the papers? Ask about those, and ask your agent for more time to cancel." },
  steps: (a) => [
    { title: "Ask while you can still walk away", text: "The letter lists each thing you need and asks for allowed, allowed with approval, or not allowed, with the section it comes from." },
    { title: "Send it to the people who want the sale", text: a.builder === true ? "Copy your agent and the builder's sales office. The builder may still control the association and be able to approve it." : "Copy your agent and the seller's agent, and ask them to help get the answer." },
    { title: a.stage === "contract" ? "Watch your contract dates" : "Make the offer depend on it", text: a.stage === "contract" ? "Ask your agent today what date you can still cancel by, and set the reply date before it." : "If the answer has not come when you make an offer, ask your agent to add a condition that you get the written approval." },
    { title: "Keep the signed answer", text: "A new board or manager may not know what was said. Keep the approval with your closing papers." },
  ],
  recipient: "HOA manager, your agent and the seller's agent emails",
  fields: [
    { key: "needs", kind: "text", long: true, label: "What do you need to be allowed? (e.g. keeping three dogs, each under 30 pounds; string lights on the patio)", when: (a) => a.money !== true || Boolean(a.needs), about: "each thing the person needs to be allowed to do or keep at the home, as short phrases that can stand alone in a list, separated by semicolons (keeping three dogs, each under 30 pounds; parking a work van in the driveway); only what they said", required: true, ask: "What do you need to be sure you can do or keep there?" },
    { key: "money", kind: "check", label: "I am worried about the association's money (reserves, special assessments, big repairs).", about: "true if they worry about the association's reserves, special assessments, budget, loans or lawsuits" },
    { key: "seen", kind: "text", long: true, label: "What you saw in the papers (e.g. the 2017 study shows $2 million in reserves; the 2023 statement shows $286,000)", when: (a) => a.money === true, about: "the figures and statements they read in the association's documents, with years, only what they said, no opinions" },
    { key: "explain", kind: "text", label: "Rules you want explained (e.g. when the association may enter the home)", about: "rules the person read or heard of and wants explained, as short phrases separated by semicolons (when the association may enter a lot or a home); not the things already listed under needs" },
    { key: "stage", kind: "choice", label: "Where are you in the purchase?", about: "looking if they have not made an offer; offer if an offer is in; contract if the contract is signed but not closed", options: choicesOf(BUY_STAGES) },
    { key: "answerBy", kind: "text", exact: true, label: "Optional: the date you need the answer by (e.g. January 8, 2027)", about: "the date they need the answer by, only if they gave one, such as the end of an option or review period" },
    { key: "builder", kind: "check", label: "It is a new home sold by the builder.", about: "true if the home is new construction or sold by the builder or developer" },
    { key: "property", kind: "text", exact: true, label: "Address of the home you may buy", about: "the address of the home they are thinking of buying, not where they live now" },
    ...SIGN.filter((f) => f.key !== "home"),
  ],
  subject: "Questions before I buy a home in the community",
  letter: (a) => beforeYouBuyLetter({ ...texts(a, "needs", "explain", "stage", "answerBy", "property", "hoaName", "name", "seen"), ...checks(a, "builder", "money") }),
  second: (a) => a.money === true && a.stage !== "looking" ? { title: "To your agent: more time before you must decide", recipient: "Your real estate agent", subject: "Please extend my date to cancel", watch: false, body: buyerAgentLetter(texts(a, "answerBy", "property", "name")) } : null,
};
