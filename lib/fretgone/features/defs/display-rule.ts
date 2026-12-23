import { DISPLAY_ITEMS, displayJointItems, displayLetter } from "@/workers/gmail/home-rules.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 旗帜、标牌、节日装饰被禁（2026-12-18，车轮先碾后做）。只有美国国旗引联邦法（Pub. L. 109-243，读过原文），其余不引法条。
export const displayRule: FeatureManifest = {
  id: "display-rule",
  title: "Your flag, sign or decorations were banned",
  what: "The HOA told you to take down a flag, a political or for-sale sign, a religious item or holiday decorations, or fined you for it: ask in writing for the exact rule, what size, place and period it does allow, and how it was applied to others; for the United States flag the letter cites the federal law.",
  example: "The manager told me to take down the American flag on my front porch because flags need approval from the architectural committee. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "For a flag, sign, religious item or seasonal decoration the association wants removed or restricts. A permanent change to the home (a flagpole foundation, a fence, paint) goes to the approval tool.",
  audience: "owner",
  card: { group: "approvals", button: "Keep your flag or sign", text: "Told to take down a flag, a sign or decorations? Ask for the exact rule and what it does allow. For the U.S. flag we cite the federal law." },
  steps: [
    { title: "Say what it is and where", text: "The flag of the United States, another flag, a political or for-sale sign, a religious item, decorations, and for how long you want it up." },
    { title: "Ask what the rule allows", text: "The letter asks for the exact rule and its date, the size, place and period it does allow, and how it was applied to other homes." },
    { title: "The United States flag", text: "Federal law stops an association from banning the U.S. flag on your own property, while allowing reasonable limits on time, place and manner. The letter cites both parts and asks which limit they rely on." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "item", kind: "choice", label: "What is it?", about: "usflag if the flag of the United States; flag if another flag; political if a political or campaign sign; sale if a for-sale or for-rent sign; holiday if holiday or seasonal decorations; religious if a religious item; other otherwise", options: choicesOf(DISPLAY_ITEMS as Record<string, string>), required: true, ask: "What is it: the U.S. flag, another flag, a political sign, a for-sale sign, holiday decorations, a religious item, or something else?" },
    { key: "where", kind: "text", label: "Where (e.g. on my front porch)", about: "where the item is displayed, short, starting with on, in or at", },
    { key: "told", kind: "text", label: "What you were told (optional)", about: "what the association told the person about it, if said" },
    { key: "approved", kind: "text", label: "Anything the association already approved (e.g. the flagpole, by email in June 2024)", about: "what the association already approved for this display (such as the flagpole) and when, if said" },
    { key: "duration", kind: "text", label: "How long you want it up (optional, e.g. until January 6)", about: "for how long the person wants to display it, if said" },
    ...SIGN,
  ],
  subject: "Request: the rule on my display",
  joint: (a) => displayJointItems({ item: typeof a.item === "string" ? a.item : "" }),
  covers: () => [/\b(applied|enforced)\b.*\b(other|garden|similar)\b/i, /\b(written )?text of (the|that|this)\b.*\brule\b/i],
  letter: (a) => displayLetter({ ...a, item: typeof a.item === "string" ? a.item : "" }),
};
