import { streetJointItems, streetLaw, streetParkingLetter } from "@/workers/gmail/street-parking.mjs";
import { STATE } from "../common";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

const facts = (a: Answers) => ({ ...texts(a, "state", "vehicle", "street", "noticeOn", "townSays", "name", "home", "hoaName"), ...checks(a, "condo", "lawyer") });

// HOA 不让在街上停车，而那条街可能是公共街道（2026-12-17，语义近邻约 4,500 个帖子）。业主从自己的邮箱发，抄送我们就跟进。
// 2026-12-23：亚利桑那、内华达、科罗拉多、犹他、佛州、明尼苏达（2027 年起）的法律写了协会管不管得着公共街道，信照着引（workers/gmail/street-authority.mjs）；别的州只要依据。
// 问州：六个州的结论和别处不一样，非问不可。问车：内华达和佛州的条文不保护拖车、房车、船。
export const streetParking: FeatureManifest = {
  id: "street-parking",
  title: "The HOA bans parking on the street outside your home",
  what: "Fined or threatened with a tow for parking on a street that may be public: dispute the association's authority over this street in writing, citing the state law that takes it away in Arizona, Nevada, Colorado, Utah, Florida and, from 2027, Minnesota; elsewhere make it show where its authority comes from. Hold the fine and the tow, and let neighbors on the street sign too.",
  example: "The Westgrove HOA in Oregon sent me a fine notice dated June 2, 2025, for parking on Alder Street in front of my house, and it says cars may be towed from there. The city told me Alder Street is a public street that it maintains. My name is Kevin Doyle, 16 Alder Street, Westgrove HOA.",
  audience: "owner",
  card: { group: "money", button: "Ask for the authority", text: "Fined or threatened with a tow for parking on a public street? In several states the association has little or no say there. Dispute its authority in writing, and ask it to hold the fine and the tow." },
  steps: (a) => {
    const f = facts(a);
    const rule = streetLaw(f);
    return [
      rule
        ? { title: "Your state has a law on this", text: rule.fact }
        : { title: "Ask where the authority comes from", text: "The letter asks the association for the recorded provision that lets it control parking on this street, whether it owns the street or holds an easement, and how owners were told. It cites no law." },
      { title: "Confirm the street is public", text: "Call or email the city, town or county and ask whether the street is public and who maintains it. Put what they say in the \"town or county\" box and the letter will mention it." },
      { title: "Ask to pause the fine and the tow", text: "The letter asks the association not to fine you or tow your vehicle until it answers, and for the hearing procedure." },
      { title: "Bring in the street", text: "Every home on the street has the same question. Neighbors can sign the same request with the button under the letter." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "vehicle", kind: "text", label: "What was parked (e.g. my car, my brother's trailer)", about: "what was parked, as a short noun phrase that fits after the word parking (my car, my brother's trailer), if said" },
    { key: "street", kind: "text", label: "The street (e.g. Maple Lane)", about: "the street name, if said" },
    { key: "noticeOn", kind: "text", label: "Date of the notice (e.g. December 1)", about: "date of the notice, if said" },
    { key: "townSays", kind: "text", label: "What the town or county told you, if anything (e.g. the town maintains Maple Lane as a public road)", about: "what the town or county told the person about the street, if said" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "lawyer", kind: "check", more: true, label: "The notice came from the association's attorney.", about: "true if an attorney or law firm for the association sent the notice" },
    ...SIGN,
  ],
  subject: "Request: the authority for this parking rule, and a hold on this notice",
  note: (a) => (a.lawyer === true ? "Send it to the attorney who wrote to you as well as the board." : null),
  joint: (a) => streetJointItems(facts(a)),
  letter: (a) => streetParkingLetter(facts(a)),
};
