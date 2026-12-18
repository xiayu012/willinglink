import { BILL_KINDS, sharedBillLetter } from "@/workers/gmail/living-rules.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 没选过的共用账单：打包的有线电视或网络、共用水费等（2026-12-18，车轮先碾后做）。不引法条。
export const sharedBill: FeatureManifest = {
  id: "shared-bill",
  title: "A shared bill you did not choose",
  what: "The HOA bills you for bulk cable or internet, shared water, trash or another service you do not use, or splits it unfairly: ask in writing for the contract, its term and cost, how the charge is divided among homes and under which provision, whether you can opt out, and when it can be ended.",
  example: "Our HOA signed a bulk cable and internet contract and now bills every home $94 a month, but I do not use the service and nobody asked the owners. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "For a recurring shared service charge passed on to every home: bulk cable or internet, shared water, trash. A wrong charge or late fee on the person's own account goes to the bill dispute tool; a rise in dues goes to the dues increase tool.",
  audience: "owner",
  card: { group: "money", button: "Question a shared bill", text: "Billed for bulk cable, internet or shared water you did not choose? Ask for the contract, how the cost is split, and whether you can opt out." },
  steps: [
    { title: "Ask for the contract", text: "Who the provider is, how long the contract runs, what it costs in total, who signed it and when the board approved it." },
    { title: "Ask how it is divided", text: "The letter asks how the cost is split among homes and which provision lets the association charge it that way." },
    { title: "Ask about the way out", text: "Whether a home can opt out, and when the contract can be ended or renegotiated. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "kind", kind: "choice", label: "Which charge?", about: "cable if bulk cable or internet; water if shared water or sewer; trash if trash or a similar service; other otherwise", options: choicesOf(BILL_KINDS as Record<string, string>) },
    { key: "amount", kind: "text", exact: true, label: "What you are billed (e.g. $94 a month)", about: "the amount billed for the shared service, with its period, if said" },
    { key: "issue", kind: "text", long: true, label: "What is wrong with it, in a sentence", about: "what the person objects to about the shared charge, short", required: true, ask: "What is wrong with the charge?" },
    ...SIGN,
  ],
  subject: "Request: a shared service charge",
  letter: (a) => sharedBillLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "" }),
};
