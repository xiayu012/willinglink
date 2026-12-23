import { roofBoardLetter, roofNeighborLetter } from "@/workers/gmail/shared-roof.mjs";
import { checks, type Answers, type FeatureManifest, SIGN, texts } from "../types";

// 两家连着的屋顶，隔壁不肯换（2026-12-23，r/HOA 1y0n9bc、1tk7803）。设计理由在 workers/gmail/shared-roof.mjs 开头。不引法条。
const parts = (a: Answers) => ({ ...texts(a, "found", "theirs", "tried", "planned", "said", "hoaName", "name", "home"), ...checks(a, "estate") });
export const sharedRoofFeature: FeatureManifest = {
  id: "shared-roof",
  title: "Replace a roof you share with next door",
  what: "Your home is attached to another one, the roof is old, and the owner next door will not replace their side, or has died and nobody answers. One letter gives them three ways to settle it, down to letting your roofer seal the joint at no cost to them. A second asks the board to approve your side now and to say in writing whether it can make the other owner act.",
  example: "We own half of a duplex. Most of the roof is original and our roofer says the seam over the shared wall could leak. The neighbor refused for years to replace their half, then passed away, and the home is in a trust. The HOA president told me the board can't force anyone, but that never made it into the minutes.",
  pickNote: "For attached homes (duplex, twin home, townhouse) where the other owner will not replace or repair their part of a shared roof. A roof the association must maintain: repair. Water already coming in from the unit above or beside: neighbor-leak.",
  audience: "owner",
  card: { group: "repairs", button: "Write to next door", text: "Attached homes, one old roof, and next door will not replace their side? Offer three ways to settle it, and get your side approved." },
  steps: (a) => [
    { title: "Find the shared wall section", text: "Look in your recorded declaration for \"party walls\" or \"shared roof\". It often says who pays when one owner does not repair. If it does, quote it to both of them." },
    ...(a.estate === true ? [{ title: "Find out who can sign", text: "The county recorder or assessor's website shows the owner's name, and often the trustee. If the home is for sale, the listing agent can reach the person who signs." }] : []),
    { title: "Get the joint written into the quote", text: "Ask your roofer for a price to replace only your side and seal the joint against the old roof, with photos before and after, and whether the warranty covers the joint." },
    { title: "Do not replace their side on your own", text: "Without their written permission you may not get the money back, and you could be blamed for damage. Your side and the joint are what you can settle now." },
    { title: "If next door does not answer", text: "Use the board's approval to replace your side. If water comes in from theirs, keep dated photos and the roofer's report: that is a separate claim against the owner of that home." },
  ],
  recipient: "The owner next door, or the trustee, executor or listing agent",
  fields: [
    { key: "found", kind: "text", long: true, label: "What a roofer or inspector found (e.g. The old and new shingles meet at a seam over the shared wall)", about: "what was found about the roof, if said", required: true, ask: "What did the roofer or inspector say about the roof?" },
    { key: "estate", kind: "check", label: "The owner next door has died, or the home is in a trust or estate.", about: "true if the owner died or the home is in a trust or estate" },
    { key: "theirs", kind: "text", exact: true, label: "The address next door (optional)", about: "the address of the attached home, if said" },
    { key: "planned", kind: "text", label: "When you want to replace your side (optional)", about: "when they want to replace their side, if said" },
    { key: "tried", kind: "text", label: "What has been tried with next door (optional)", about: "what was tried with the other owner, if said" },
    { key: "said", kind: "text", quoted: true, label: "What the board said about its power to act, in its words (optional)", about: "the board's own words about its power, only if quoted" },
    ...SIGN,
  ],
  subject: "Our shared roof: three ways to settle it",
  covers: () => [/party wall|shared (?:wall|roof)/i, /approv/i, /minutes/i],
  second: (a) => ({ title: "To the board: approve my side, and say in writing what the association can do", recipient: "Board and manager emails", subject: "Shared roof: approval and a written answer", body: roofBoardLetter(parts(a)) }),
  letter: (a) => roofNeighborLetter(parts(a)),
};
