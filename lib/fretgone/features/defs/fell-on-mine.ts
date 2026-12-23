import { fellJointItems, fellToBoard, fellToOwnInsurer } from "@/workers/gmail/fell-on-mine.mjs";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

const parts = (a: Answers) => ({ ...texts(a, "fell", "from", "when", "hit", "cost", "seen", "before", "asked", "insurer", "deductible", "claim", "hoaName", "name", "home"), ...checks(a, "more") });

// 小区的外板、瓦、水槽、灯、大门杆自己掉下来或撞上来，砸坏了车或别的东西（2026-12-23，r/HOA 1kci4fk）。先查别的、先围起来，再走两家保险。
// 不引法条，也不问州：谁赔看过失和小区文件，没有一条专管这件事的法。
export const fellOnMine: FeatureManifest = {
  id: "fell-on-mine",
  title: "Get paid when part of the building falls on your car",
  what: "A board, tile, gutter, light, gate or other part of the community came down or swung into something of yours. One letter asks the board to check the rest before someone is hurt, report it to the association's liability insurer, say who maintains that part, and show earlier cases. If you use your own car or home insurance, a second letter asks it to get the money back from the association, including your deductible.",
  example: "A long fascia board fell off the balcony above our driveway on May 3 and landed on the hood of my car. The nails had rusted. The body shop says $6,000. The man who put it back said it has happened four or five times at other units. The HOA president ignores me, and my car insurance will pay but wants my $1,000 deductible. I'm Sam Ortiz, Unit 12, Alder Court in Virginia.",
  pickNote: "When a part of the building or grounds that nobody was working on came loose, fell or swung and damaged a car or other belongings: a fascia board, roof tile, gutter, light, sign, gate arm, common-area limb. Use crew-damage when a crew was working there, repair when it is a leak or something worn out that damaged nothing, and damage beside this once someone is ready to talk about the amount.",
  audience: "owner",
  card: { group: "money", button: "Ask their insurer to pay", text: "A board, tile or gate came down on your car? Ask the board to check the rest, report it to its insurer and show earlier cases. Ask your own insurer to get your deductible back." },
  steps: (a) => [
    { title: "Keep the proof", text: "Photograph the damage, the place it fell from and what held it. Ask the person who put it back to tell you in writing what they saw. Move your car, and do not stand under parts that still look loose." },
    { title: "Send the letter to the board", text: "It asks for one easy thing first: report this to the association's liability insurer. The board does not have to decide who is at fault to do that." },
    a.insurer
      ? { title: "Ask your own insurer to go after the money", text: "Your insurer can ask the association's insurer to pay it back and can include your deductible. The second letter asks whether it will. Send it the claim number when the board gives you one." }
      : { title: "Your own insurance is the other way", text: "If the board stays silent, your car or home insurance may pay first and then ask the association for the money. Ask about the deductible and the premium before you claim." },
    { title: "Still nothing", text: "Small claims court can decide who owes what is left, usually without a lawyer. Bring the estimate, the photos, this letter and the date you sent it." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "fell", kind: "text", label: "What came down (e.g. a 12-foot fascia board)", about: "the thing that fell, came loose or swung, a short noun phrase with a or the", required: true, ask: "What came down?" },
    { key: "hit", kind: "text", label: "What it damaged (e.g. the hood of my car)", about: "what was damaged, a short noun phrase that fits after the word damaged", required: true, ask: "What did it damage?" },
    { key: "from", kind: "text", label: "Where it came from (e.g. the balcony above the driveway)", about: "the part of the building or grounds it came from, a short noun phrase" },
    { key: "when", kind: "text", label: "When (e.g. May 3)", about: "when it happened" },
    { key: "cost", kind: "text", label: "Repair estimate (e.g. $6,000)", about: "the repair estimate, if said" },
    { key: "seen", kind: "text", long: true, label: "Why it came down, if you could see (e.g. the nails had rusted)", about: "what was seen of the cause, only facts they saw or were told; no conclusion about who is at fault" },
    { key: "before", kind: "text", long: true, label: "Has it happened before? Who told you?", about: "earlier times the same kind of thing fell or came loose, and who said so, one sentence; leave out if not said" },
    { key: "asked", kind: "text", long: true, label: "What you already asked the association, and the answer", about: "whom they already contacted and what came back, one sentence; leave out if nothing yet" },
    { key: "insurer", kind: "text", label: "Your own insurer, if you made a claim (e.g. my car insurance)", about: "the person's own insurer or kind of insurance if they opened or plan to open a claim there, a short noun phrase with my, or the company name" },
    { key: "deductible", kind: "text", exact: true, label: "Your deductible (e.g. $1,000)", about: "the deductible amount, if said", when: (a) => Boolean(a.insurer) },
    { key: "claim", kind: "text", exact: true, more: true, label: "Your claim number (optional)", about: "their own claim number, if said", when: (a) => Boolean(a.insurer) },
    { key: "more", kind: "check", label: "Other parts look loose now.", about: "true only if they said other similar parts look loose or unsafe right now" },
    ...SIGN,
  ],
  subject: "Damage from a falling part of the building: please report it to the insurer",
  second: (a) => {
    const body = fellToOwnInsurer(parts(a));
    return body ? { title: "To your own insurer: please get my deductible back", recipient: "Your own insurer or adjuster", subject: "My claim: please recover it from the association, with my deductible", body, watch: false } : null;
  },
  joint: (a) => fellJointItems(parts(a)),
  letter: (a) => fellToBoard(parts(a)),
};
