import { streetParkingLetter } from "@/workers/gmail/street-parking.mjs";
import { type FeatureManifest, SIGN, texts } from "../types";

// HOA 不让在街上停车，而那条街可能是公共街道（2026-12-17，语义近邻约 4,500 个帖子）。没有后台流程、不引法条，业主从自己的邮箱发。
export const streetParking: FeatureManifest = {
  id: "street-parking",
  title: "The HOA bans parking on the street outside your home",
  what: "Fined or threatened with a tow for parking on a street that may be public: ask the association in writing where its authority over this street comes from, whether it owns the street, how owners were told, and to hold the fine and the tow.",
  example: "The Westgrove HOA in Oregon sent me a fine notice dated June 2, 2025, for parking on Alder Street in front of my house, and it says cars may be towed from there. The city told me Alder Street is a public street that it maintains. My name is Kevin Doyle, 16 Alder Street, Westgrove HOA.",
  audience: "owner",
  card: { group: "money", button: "Ask for the authority", text: "Fined or threatened with a tow for parking on a street that may be public? Ask the association in writing where its authority over this street comes from, whether it owns the street, how owners were told, and to hold the fine and the tow. It cites no law." },
  steps: [
    { title: "Ask where the authority comes from", text: "The letter asks the association for the recorded provision that lets it control parking on this street, whether it owns the street or holds an easement, and how owners were told." },
    { title: "Ask to pause the fine and the tow", text: "It asks the association not to fine you or tow your vehicle until it answers, and for the hearing procedure. It cites no law." },
    { title: "Ask the town or county too", text: "Call or email the town or county and ask whether the street is a public road and who maintains it. Put what they say in the \"town or county\" box and the letter will mention it." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "street", kind: "text", label: "The street (e.g. Maple Lane)", about: "the street name, if said" },
    { key: "noticeOn", kind: "text", label: "Date of the notice (e.g. December 1)", about: "date of the notice, if said" },
    { key: "townSays", kind: "text", label: "What the town or county told you, if anything (e.g. the town maintains Maple Lane as a public road)", about: "what the town or county told the person about the street, if said" },
    ...SIGN,
  ],
  subject: "Request: the authority for this parking rule, and a hold on this notice",
  letter: (a) => streetParkingLetter(texts(a, "street", "noticeOn", "townSays", "name", "home", "hoaName")),
};
