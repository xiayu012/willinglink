import { accessCutoffLetter, ACCESS_WHAT } from "@/workers/gmail/access-cutoff.mjs";
import { choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 门禁、车库、信箱或设施被停用（2026-12-17，语义近邻约 200 个帖子）。没有后台流程、不引法条：只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
export const accessCutoff: FeatureManifest = {
  id: "access-cutoff",
  title: "The HOA shut off your gate fob, garage or mailbox",
  what: "Locked out over your account or a dispute: ask in writing to restore the access you need to get into your home, and to see the rule, the notice and hearing, and an itemized balance with any disputed amount shown separately.",
  example: "On May 3 our HOA shut off my garage remote over a $212 balance that I say I paid on April 22. I need my garage access and gate fob restored so I can get into my home, and I want the rule and the notice behind the shutoff. I'm Marcus Hill in Florida at 45 Coral Bay Way, Palm Shores HOA.",
  audience: "owner",
  card: { group: "money", button: "Ask to restore access", text: "Locked out over your account or a dispute? Ask in writing to restore the access you need to get into your home, and to see the rule, the notice and hearing, and an itemized balance with any disputed amount shown separately. It cites no law." },
  steps: [
    { title: "Ask to get back in first", text: "If your building entry, garage or mailbox was shut off, the letter asks the association to restore the access you need to get into your home within 7 days while the rest is sorted out." },
    { title: "Ask for the basis and the notice", text: "It asks for the rule that allows it, the notice and hearing you were offered, and an itemized statement with any disputed amount shown separately. It cites no law." },
    { title: "Keep paying what you do not dispute", text: "If part of the balance is right, paying it makes the rest of the discussion easier. The letter does not say you owe or do not owe." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "what", kind: "choices", label: "What was shut off (tick all that apply)", about: "what was shut off", options: choicesOf(ACCESS_WHAT as Record<string, string>), required: true, ask: "What was shut off: the building or gate entry, the garage or parking space, the mailbox or package room, or the pool, gym or other shared facilities?" },
    { key: "cutOn", kind: "text", label: "Date it was shut off (e.g. December 5)", about: "date it was shut off, if said" },
    { key: "reason", kind: "text", label: "Why you think it was shut off (e.g. my account is behind)", about: "why the person thinks it was shut off, if said" },
    ...SIGN,
  ],
  subject: "Request: restore access and show the basis for turning it off",
  letter: (a) => accessCutoffLetter({ ...a, ...lists(a, "what") }),
};
