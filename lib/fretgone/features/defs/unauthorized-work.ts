import { unauthorizedWorkLetter } from "@/workers/gmail/unauthorized-work.mjs";
import { type FeatureManifest, SIGN, texts } from "../types";

// 董事或董事会没经同意就派人在业主的地方动工、改了他的房子或院子。不引法条、不指控任何人，业主从自己的邮箱发。
export const unauthorizedWork: FeatureManifest = {
  id: "unauthorized-work",
  pickNote: "Only when the association or a director sent someone to work on their property or changed it without their consent; not for accidental damage when what they want is to be paid.",
  title: "Someone worked on your property without asking",
  what: "A director or the board had a contractor work on your property or changed your home or yard without permission: ask in writing to stop, to see the written authority, who did it and who pays for the damage.",
  example: "On Thursday, March 13, 2025, a contractor brought in by board member Ed Sorensen cut down two trees in my backyard and tore out part of my fence, saying the board had approved it. I was never asked, and the damage to the fence and trees is about $3,200 so far. I want to see the written authority for this work, know who arranged it, and have it stopped, with the cost of the damage covered. My name is Ana Bello, 77 Quail Run, Nevada, Sagebrush Meadows HOA.",
  audience: "owner",
  card: { group: "money", button: "Ask them to stop and show authority", text: "A director or the board sent a contractor onto your property, or changed your home or yard, without your permission? Ask in writing to stop, to see the written authority, and who pays for the damage. It cites no law and accuses no one." },
  steps: [
    { title: "Ask them to stop and show their authority", text: "The letter asks the board to confirm in writing that no more work will be done on your property without your written agreement, and to show the board decision or the rule that allowed it." },
    { title: "Ask who did it and who pays", text: "It asks who gave the instruction, who the contractor is, and who will repair the damage and by when. It asks to put this on the agenda of the next board meeting." },
    { title: "Keep your own record", text: "Take photos of the damage and the date today. The letter cites no law and does not accuse anyone." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "what", kind: "text", label: "What was done (one short line)", about: "what was done, one short line", required: true, ask: "What was done to your property, and where?" },
    { key: "where", kind: "text", label: "Where (e.g. my back yard)", about: "where it was done" },
    { key: "when", kind: "text", label: "When (e.g. December 3)", about: "when it was done" },
    { key: "who", kind: "text", label: "Who arranged it, if you know (e.g. the board president)", about: "who arranged it, if said" },
    { key: "contractor", kind: "text", exact: true, label: "The contractor, if you know", about: "the contractor's name, if said" },
    { key: "damage", kind: "text", label: "The damage or result (one short line)", about: "the damage or result, one short line" },
    ...SIGN,
  ],
  subject: "Request: stop work and show the authority for it",
  letter: (a) => unauthorizedWorkLetter(texts(a, "what", "where", "when", "who", "contractor", "damage", "name", "home", "hoaName")),
};
