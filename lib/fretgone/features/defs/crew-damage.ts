import { crewDamageJointItems, crewDamageToBoard, crewDamageToContractor } from "@/workers/gmail/crew-damage.mjs";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

const parts = (a: Answers) => ({ ...texts(a, "crew", "doing", "where", "when", "damage", "seen", "kept", "told", "denial", "owner", "others", "hoaName", "name", "home"), ...checks(a, "unsafe") });

// 协会请的人干正常的活（割草、铲雪、喷漆、修路）时弄坏了业主的东西（2026-12-23，r/HOA 1mipwka）。两封信：董事会一封（我们跟进），承包商一封（小区以外的人，不抄送我们）。
// 和“擅自施工”分开：那一封要对方停工、出示授权；这里没人反对这份活，只要弄安全、查清楚、修好。
// 不引法条，也不问州：谁赔看过失和合同，没有一条专管这件事的法。
export const crewDamage: FeatureManifest = {
  id: "crew-damage",
  pickNote: "When a crew the association hired broke or damaged something of theirs while doing ordinary work nobody objects to (a landscaper's trimmer threw a rock through a window, a snow plow hit a fence, painters sprayed a car), above all when the association and the contractor each deny it or stop answering. Use this and not unauthorized-work, which asks for the work itself to stop. Offer damage beside it once someone is ready to talk about the amount. Not for a leak or a fallen limb.",
  title: "Get damage by the HOA's crew repaired",
  what: "A landscaper, painter, plow or other crew working for the association broke something of yours. One letter asks the board to make it safe now, name who will repair it and by when, and bring in the contractor's insurer. A second asks the contractor to report it to its insurer and show the evidence for anything it denies.",
  example: "The HOA's landscapers were weed-whacking outside my patio on July 17 and minutes later a glass panel shattered. I found a small rock next to it and kept it. Maintenance told us the HOA would fix it, but the landscaper now says it was broken from inside and won't say who inspected it. The broken glass is still there. I'm Dana Ruiz, Unit 104, Alder Court Condos in Florida.",
  audience: "owner",
  card: { group: "money", button: "Ask who will repair it and when", text: "The HOA's landscaper, painter or plow broke something of yours? Ask the board to make it safe, name who repairs it and by when, and bring in the contractor's insurer." },
  steps: [
    { title: "Take photos, then make it safe", text: "Photograph it from inside and outside, with where the pieces fell. Keep the rock or broken piece. Then cover it, and keep the receipt: you do not have to leave it dangerous to prove your case." },
    { title: "Ask the board who will repair it", text: "The association hired the crew, so it has the work order and the contractor's insurance certificate. The letter asks for both, and for a repair date." },
    { title: "Ask the contractor for its evidence", text: "A separate letter asks the contractor to report this to its liability insurer, and to show the inspection behind anything it denies." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "doing", kind: "text", label: "What the crew was doing (e.g. weed-whacking)", about: "what the crew was doing, an -ing phrase that fits after 'the crew was', e.g. weed-whacking", required: true, ask: "What was the crew doing when it happened?" },
    { key: "damage", kind: "text", label: "What was broken (one short line)", about: "what was broken and whether it is still broken, one short line, only the damage and not the cause", required: true, ask: "What was broken?" },
    { key: "where", kind: "text", label: "Where the crew was working (e.g. outside the patio)", about: "where the crew was working, a short place phrase" },
    { key: "when", kind: "text", label: "When (e.g. July 17)", about: "when it happened" },
    { key: "crew", kind: "text", exact: true, label: "The contractor's name, if you know it", about: "the contractor's company name, only if the person gave a name; leave out for words like 'the landscaper'" },
    { key: "seen", kind: "text", long: true, label: "What you saw or heard", about: "what was seen or heard and when, in the person's words, only facts, no conclusion about who is at fault" },
    { key: "kept", kind: "text", label: "What you kept (e.g. the rock, photos)", about: "evidence they have: photos, the object, video, witnesses" },
    { key: "told", kind: "text", long: true, label: "What the association told you, and who said it", about: "what the manager, maintenance staff or a board member said about it and who said it, one or two sentences" },
    { key: "denial", kind: "text", long: true, label: "What the contractor says, if it denies it", about: "what the contractor says happened and any inspection it claims, one or two sentences; leave out if it has not denied it" },
    { key: "unsafe", kind: "check", label: "It is still open, sharp or unsafe.", about: "true if it is still dangerous or open to weather: broken glass in place, a hole, exposed wiring, a door or window that does not close" },
    { key: "owner", kind: "text", label: "If you are writing for someone else, who (e.g. my mother, Rosa Ruiz)", about: "whose home it is when the person writes for someone else, e.g. 'my mother, Rosa Ruiz'; leave out if it is their own home" },
    { key: "others", kind: "text", label: "Other homes damaged by the association's crews, if any", about: "other homes or cars the association's crews have damaged, if the person said so" },
    ...SIGN,
  ],
  subject: "Request: repair damage by the association's crew",
  note: () => "Before you spend much on the repair, look at who maintains this part in your governing documents, and ask your own insurer what a claim would do to your deductible and premium.",
  second: (a) => ({ title: "To the contractor: report it to your insurer and show the evidence", recipient: "The contractor", subject: "Damage during your work for the association", body: crewDamageToContractor(parts(a)), watch: false }),
  joint: (a) => crewDamageJointItems(texts(a, "others")),
  letter: (a) => crewDamageToBoard(parts(a)),
};
