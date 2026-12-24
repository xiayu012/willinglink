import { accessCutoffLetter, ACCESS_WHAT } from "@/workers/gmail/access-cutoff.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { checks, choicesOf, lists, SIGN, type FeatureManifest } from "../types";

/* 门禁、车库、信箱或设施被停用（2026-12-17，语义近邻约 200 个帖子）。没有后台流程；业主从自己的邮箱发。条文在 access-cutoff.mjs。 */
export const accessCutoff: FeatureManifest = {
  id: "access-cutoff",
  title: "Your gate fob, key or parking permit was shut off or never given",
  what: "Never got a key, gate fob, gate code or parking permit, or they want a fee for it: ask for it in writing, and for no towing until the permit is there. Or locked out over your account or a dispute: ask in writing to restore the access you need to get into your home, and to see the rule, the notice, any hearing, and an itemized balance with any disputed amount shown separately. If it is over money, also ask for a payment plan. For a building door or garage, ask for a way in today.",
  example: "On May 3 our HOA shut off my garage remote over a $212 balance that I say I paid on April 22. I need my garage access and gate fob restored so I can get into my home, and I want the rule and the notice behind the shutoff. I'm Marcus Hill in Florida at 45 Coral Bay Way, Palm Shores HOA.",
  audience: "owner",
  card: { group: "money", button: "Ask for access", text: "Never got your key, fob or parking permit? Ask for it in writing, and for no towing until it arrives. Locked out over your account? Ask for a way in today, an itemized balance and a payment plan. Where we have read your state's limit on keeping you out, the letter states it." },
  steps: (a) => a.never === true ? [
    { title: "Ask for it once, completely", text: "Say what you need, when you asked before, and by when. The letter asks them to list anything missing in one reply." },
    { title: "Waiting for a parking permit", text: "It asks them to confirm in writing that your car will not be towed meanwhile. Until they do, park where no permit is needed." },
  ] : [
    { title: "Ask to get back in first", text: "If your building entry or garage was shut off, the letter asks for a way in today: access back on, a temporary key or code, or someone to let you in. Send it, then call the manager and say the same." },
    { title: "Ask for the basis and the account", text: "It asks for the rule that allows it, the notice, any hearing you were offered, and an itemized statement with each charge and payment. If it is over money, it also asks for a written payment plan." },
    { title: "Keep paying what you do not dispute", text: "If part of the balance is right, paying it makes the rest of the discussion easier. The letter does not say you owe or do not owe." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "what", kind: "choices", label: "What is it about? (tick all that apply)", about: "what was shut off or never given; permit for a parking permit, sticker or decal", options: choicesOf(ACCESS_WHAT as Record<string, string>), required: true, ask: "What is it: the building or gate entry, the garage or parking space, the mailbox or package room, a parking permit, or the pool, gym or other shared facilities?" },
    { key: "never", kind: "check", label: "I was never given it (a key, fob, code or permit).", about: "true if the person never got the key, fob, card, code, permit or sticker, or is still waiting for it; not when a working one was shut off" },
    { key: "item", kind: "text", label: "What you need (e.g. a gate card for my home)", about: "the thing itself as a short noun phrase (a pool key, my parking permit for 2027)", when: (a) => a.never === true },
    { key: "asked", kind: "text", label: "When you asked before (e.g. by email on July 2)", about: "only when and how they asked before (by email on July 2)", when: (a) => a.never === true },
    { key: "fee", kind: "text", label: "What they want to charge, if anything (e.g. $75)", about: "the fee they were told, only the amount", when: (a) => a.never === true },
    { key: "car", kind: "text", label: "Your car, if it is about parking (make, color, plate)", about: "the make, color or plate of the car, only if the person gave it", when: (a) => a.never === true },
    { key: "needBy", kind: "text", label: "When you need it by (e.g. August 3, when I move in)", about: "the date the person needs it by, if said", when: (a) => a.never === true },
    { key: "cutOn", kind: "text", label: "Date it was shut off (e.g. December 5)", about: "date it was shut off, if said", when: (a) => a.never !== true },
    { key: "reason", kind: "text", label: "Why you think it was shut off (e.g. my account is behind)", about: "why the person thinks it was shut off, if said", when: (a) => a.never !== true },
    { key: "state", kind: "state", label: "State (optional)", about: "State (optional)", states: MEETING_STATES, when: (a) => a.never !== true },
    ...SIGN,
  ],
  subject: (a) => (a.never === true ? "Request: my key, gate access or parking permit" : "Request: restore access and show the basis for turning it off"),
  letter: (a) => accessCutoffLetter({ ...a, ...lists(a, "what"), ...checks(a, "never") }),
};
