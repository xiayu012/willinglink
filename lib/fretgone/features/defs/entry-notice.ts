import { ENTRY_KINDS, entryNoticeLetter } from "@/workers/gmail/entry-notice.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// HOA 要进我家或院子（2026-12-18，车轮先碾后做）。没有后台流程，不引法条；业主从自己的邮箱发出。
export const entryNotice: FeatureManifest = {
  id: "entry-notice",
  title: "The HOA wants to enter your home",
  what: "The association, the manager or a contractor wants to come into your unit, balcony or yard, or already came in without telling you: ask in writing for the provision that allows entry, written notice with the date and purpose, a time you agree on with you present, and who answers for any damage.",
  example: "Our condo manager says a contractor will enter my unit 4B next Tuesday to inspect the electrical panel, and if I refuse they will fine me. I am not against the inspection but I want proper notice and to be there. Weekdays after 5 pm work for me. I'm Ana Reyes, Unit 4B, Oak Hollow Condominium Association.",
  pickNote: "When the issue is the association, manager or its contractor entering the person's own home, balcony or yard, planned or already done. Not for work the association did to the property without permission (use the unauthorized work tool), and not for a neighbor trespassing.",
  audience: "owner",
  card: { group: "repairs", button: "Set terms for entry", text: "The HOA or its contractor wants to come into your home or yard, or already did without notice? Ask for the rule that allows it, written notice, and a time you agree on." },
  steps: [
    { title: "You are not refusing", text: "The letter says you will allow what the governing documents allow. It asks for it to be done properly, which protects you from a fine for refusing." },
    { title: "Ask for the provision and notice", text: "It asks for the exact provision, the date, time window and purpose in writing, and who will come." },
    { title: "Ask for a time with you present", text: "Except in a real emergency, entry at an agreed time with you or someone you name there, and a clear answer on who pays for damage. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "kind", kind: "choice", label: "What is happening?", about: "planned if they want to come in and the person wants it done properly; happened if someone already entered without notice; refused if the person said no and is threatened with a fine or forced entry", options: choicesOf(ENTRY_KINDS as Record<string, string>) },
    { key: "where", kind: "text", label: "Where (e.g. my unit 4B, my back yard)", about: "the place they want to enter or entered, short, starting with my", required: true, ask: "Where do they want to come in: your unit, your balcony, your yard?" },
    { key: "purpose", kind: "text", label: "The purpose you were given (optional)", about: "the reason the association gave for entering, if said" },
    { key: "when", kind: "text", label: "The date they named or came in (optional)", about: "the date of the planned or past entry, if said" },
    { key: "times", kind: "text", label: "Times that work for you (optional)", about: "when the person is available for the entry, if said" },
    ...SIGN,
  ],
  subject: "Entry to my home: notice and terms",
  letter: (a) => entryNoticeLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "" }),
};
