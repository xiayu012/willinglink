import { plannedJointItems, plannedWorkLetter, unauthorizedWorkLetter, utilityLineLetter } from "@/workers/gmail/unauthorized-work.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { checks, type FeatureManifest, SIGN, texts } from "../types";

// 董事或董事会没经同意就派人动工：业主的地方，或公共区域（树、泳池、景观）。不指控任何人，业主从自己的邮箱发。
// 只有两种情况引法条：加州、且议程没列这件事（Civ. Code §4930、§4955）；为修公共部位进来弄坏了东西（28 个辖区，unit-access-damage.mjs）。
export const unauthorizedWork: FeatureManifest = {
  id: "unauthorized-work",
  pickNote: "When the association or a director is doing or did work without consent, on their own property or on common property (trees being cut, something torn out), and they want it stopped. Also when a crew the association sent came inside their lot or fence without asking and cut or took something out: this is the written letter, even if they want to be paid; offer damage too. When the work was ordinary and the crew broke something by accident, use crew-damage instead. Also when the association announces work on their own property and will bill them for it, before it starts: tick planned. Not when the association has done no work and only fines them, or demands that they remove, test or change something at their own cost: that is fine-dispute. Not for damage nobody was sent to do (a fallen limb, a leak). Not when the work is finished and the problem is a contractor's bill for it (contractor-bill). If more of it is about to happen and cannot be undone, write this letter today with the ongoing box ticked (it asks for an answer by tomorrow) and offer urgent-stop in the same answer, which prepares the court papers. Do not tell them mediation has to come first; some states that require it make an exception for urgent orders.",
  title: "Stop work the board ordered without asking",
  what: "A director or the board had a contractor work on your property or changed your home or yard without permission: ask in writing to stop, to see the written authority, who did it and who pays for the damage. If they cut an internet, power or gas line, a second letter gets the company that owns it to write to the board itself. If the work has not started and you were told you will be billed, it asks for the inspection of your own home, the rule, the price and the chance to hire your own contractor first.",
  example: "On Thursday, March 13, 2025, a contractor brought in by board member Ed Sorensen cut down two trees in my backyard and tore out part of my fence, saying the board had approved it. I was never asked, and the damage to the fence and trees is about $3,200 so far. I want to see the written authority for this work, know who arranged it, and have it stopped, with the cost of the damage covered. My name is Ana Bello, 77 Quail Run, Nevada, Sagebrush Meadows HOA.",
  audience: "owner",
  card: { group: "money", button: "Ask them to stop and show authority", text: "A director or the board sent a contractor onto your property, or changed your home or yard, without your permission? Ask in writing to stop, to see the written authority, and who pays for the damage. It accuses no one." },
  steps: [
    { title: "Ask them to stop and show their authority", text: "The letter asks the board to confirm in writing that no more work will be done on your property without your written agreement, and to show the board decision or the rule that allowed it." },
    { title: "Ask who did it and who pays", text: "It asks who gave the instruction, who the contractor is, and who will repair the damage and by when. It asks to put this on the agenda of the next board meeting." },
    { title: "Keep your own record", text: "Take photos of the damage and the date today. The letter does not accuse anyone." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "state", kind: "state", label: "Select your state", about: "US state of the home, full name", states: MEETING_STATES },
    { key: "shared", kind: "check", label: "It is on common property, not on my own lot.", about: "true if the work is on common or shared property" },
    { key: "planned", kind: "check", label: "Nothing has been done yet. They say they will do it and charge me.", about: "true if the association announced work on the person's own property that has not started, and will bill the person for it" , when: (a) => a.shared !== true },
    { key: "charge", kind: "text", label: "The charge they named (e.g. $1,400)", about: "the amount or fee the association says it will charge for the planned work", when: (a) => a.planned === true },
    { key: "sameFor", kind: "text", label: "If other homes got the same wording: which (e.g. five homes in our row)", about: "other homes that received the same work order or wording, a short phrase", when: (a) => a.planned === true },
    { key: "side", kind: "text", long: true, label: "What you see there yourself (e.g. the slab is level and has not sunk)", about: "what the person says about the actual condition", when: (a) => a.planned === true },
    { key: "ongoing", kind: "check", label: "More work is coming in the next few days.", about: "true if the work is still going on or more of it is expected within days", when: (a) => a.planned !== true },
    { key: "next", kind: "text", label: "When the next work is expected (e.g. on Monday at 7 am)", about: "when the next work is expected, as a phrase that fits after 'more work is planned'", when: (a) => a.ongoing === true || a.planned === true },
    { key: "unlisted", kind: "check", label: "The meeting agenda did not list this work.", about: "true if the agenda or notice did not list this decision, or described it as something else" },
    { key: "agenda", kind: "text", label: "What the agenda said, if anything", about: "the exact words the agenda used, if they gave them" },
    { key: "what", kind: "text", label: "What was done (one short line)", about: "what was done, one short line", required: true, ask: "What was done to your property, and where?" },
    { key: "where", kind: "text", label: "Where (e.g. my back yard)", about: "where it was done" },
    { key: "when", kind: "text", label: "When (e.g. December 3)", about: "when it was done" },
    { key: "who", kind: "text", label: "Who arranged it, if you know (e.g. the board president)", about: "who arranged it, if said" },
    { key: "contractor", kind: "text", exact: true, label: "The contractor, if you know", about: "the contractor's name, if said" },
    { key: "damage", kind: "text", label: "The damage or result (one short line)", about: "the damage or result, one short line" },
    { key: "utility", kind: "text", exact: true, label: "If a line or meter was cut: the company it belongs to (e.g. Spectrum)", about: "the internet, phone, power, gas or water company whose line or equipment was cut, moved or taken, only the company name", when: (a) => a.shared !== true },
    { key: "newLine", kind: "text", exact: true, label: "When the company will put in the new line (e.g. Monday)", about: "the day the company will install the replacement, only the day", when: (a) => typeof a.utility === "string" && a.utility !== "" },
    { key: "entry", kind: "check", label: "They came in to work on something shared (roof, pipe, outside wall).", about: "true if the crew entered the person's home or lot to work on a shared part of the community, such as a roof, pipe or outside wall", when: (a) => typeof a.damage === "string" && a.damage !== "" && a.shared !== true },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit", when: (a) => a.entry === true },
    ...SIGN,
  ],
  subject: (a) => (a.planned === true && a.shared !== true ? "Before you do this work and charge me" : "Request: stop work and show the authority for it"),
  joint: (a) => (a.planned === true && a.shared !== true ? plannedJointItems(typeof a.sameFor === "string" ? a.sameFor : "") : []),
  note: (a) => (a.ongoing === true ? "The letter asks for an answer by tomorrow. Do not wait for it: open Ask a court to pause work that cannot be undone and get the papers ready today." : a.state === "California" && a.unlisted === true ? "California does not let a board act at an ordinary meeting on something its agenda did not list (Civ. Code §4930). A member can ask a court to stop it, so if more work is coming, do not wait for mediation before asking a lawyer about a temporary order." : null),
  // 线是网络、电力公司的，就把那家公司也拉进来：它有自己的理由和分量去找协会。
  second: (a) => (a.utility && a.shared !== true ? { title: `To ${a.utility}: record the damage and write to the association`, recipient: String(a.utility), subject: "Your line at my home was damaged", body: utilityLineLetter(texts(a, "utility", "what", "where", "when", "who", "newLine", "name", "home", "hoaName")), watch: false } : null),
  letter: (a) => a.planned === true && a.shared !== true ? plannedWorkLetter(texts(a, "what", "where", "next", "charge", "sameFor", "side", "name", "home", "hoaName")) : unauthorizedWorkLetter({ ...texts(a, "what", "where", "when", "who", "contractor", "damage", "utility", "newLine", "state", "agenda", "next", "name", "home", "hoaName"), ...checks(a, "shared", "unlisted", "ongoing", "entry", "condo") }),
};
