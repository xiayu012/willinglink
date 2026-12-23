import { BILL_KINDS, sharedBillLetter } from "@/workers/gmail/living-rules.mjs";
import { AMENDMENT_CONDO_ONLY, amendmentLaw } from "@/workers/gmail/amendment-recorded.mjs";
import { purposeFeeJointItems, purposeFeeLetter, purposeFeeNeighbors } from "@/workers/gmail/purpose-fee.mjs";
import { STATE } from "../common";
import { type Answers, checks, choicesOf, SIGN, type FeatureManifest, texts } from "../types";

// 只有一部分人交、说好专用的钱（2026-12-23 读帖 1p9wnuo）：换成问账、问归谁修、请董事会表决的信，再给一起交钱的邻居一封。理由在 purpose-fee.mjs。
const forOne = (a: Answers) => a.kind === "purpose";
const fee = (a: Answers) => ({ ...texts(a, "item", "amount", "promise", "spent", "own", "state", "hoaName", "name", "home"), ...checks(a, "changed", "condo") });
const twoLaws = (state: string) => AMENDMENT_CONDO_ONLY.includes(state) || amendmentLaw(state, true)?.cite !== amendmentLaw(state)?.cite;

// 没选过的共用账单：打包的有线电视或网络、共用水费等（2026-12-18，车轮先碾后做）。不引法条。
export const sharedBill: FeatureManifest = {
  id: "shared-bill",
  title: "A shared bill you did not choose",
  what: "The HOA bills you for bulk cable or internet, shared water, trash or another service you do not use, or splits it unfairly: ask in writing for the contract, its term and cost, how the charge is divided among homes and under which provision, whether you can opt out, and when it can be ended. Also for a separate fee only some homes pay, set up for one thing such as garages, a dock or an elevator: ask what was collected and spent each year, who must repair it, and for a vote to use the fee for it first or stop charging it.",
  example: "Our HOA signed a bulk cable and internet contract and now bills every home $94 a month, but I do not use the service and nobody asked the owners. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "Choose kind purpose when only some homes pay a separate fee meant for one thing and the money went elsewhere or they are now told to pay for that thing themselves. Otherwise for a recurring shared service charge passed on to every home: bulk cable or internet, shared water, trash. A wrong charge or late fee on the person's own account goes to the bill dispute tool; a rise in dues goes to the dues increase tool.",
  audience: "owner",
  card: { group: "money", button: "Question a shared bill", text: "Billed for bulk cable, internet or shared water you did not choose? Ask for the contract, how the cost is split, and whether you can opt out." },
  steps: (a) => forOne(a) ? [
    { title: "Send the letter to the board", text: "It asks who must repair what the fee is for, what was collected and spent each year, and for a vote: use the fee for it first, or stop charging it. Keep paying the fee meanwhile, so no late charges are added." },
    { title: "Write to the others who pay it", text: "They hold the other half of the facts: what each was told the fee was for, and who paid for past repairs. Send them the second letter, and ask them to sign the same request." },
    { title: "Hold off on paying for the work", text: "If nothing is unsafe, wait for the written answer before you buy the replacement yourself. If it cannot wait, tell the board in writing first, take photos and keep the bill." },
    { title: "Read what they send", text: "If the recorded declaration makes this the association's job, reply with that section and ask for the repair. If it makes it yours, the question left is why you still pay the fee. Changing the declaration itself takes a vote of the owners." },
  ] : [
    { title: "Ask for the contract", text: "Who the provider is, how long the contract runs, what it costs in total, who signed it and when the board approved it." },
    { title: "Ask how it is divided", text: "The letter asks how the cost is split among homes and which provision lets the association charge it that way." },
    { title: "Ask about the way out", text: "Whether a home can opt out, and when the contract can be ended or renegotiated. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "kind", kind: "choice", label: "Which charge?", about: "cable if bulk cable or internet; water if shared water or sewer; trash if trash or a similar service; purpose if a separate fee only some homes pay, set up for one thing such as garages; other otherwise", options: choicesOf(BILL_KINDS as Record<string, string>) },
    { key: "amount", kind: "text", exact: true, label: "What you are billed (e.g. $94 a month)", about: "the amount billed for the shared service, with its period, if said" },
    { key: "issue", kind: "text", long: true, label: "What is wrong with it, in a sentence", about: "what the person objects to about the shared charge, short", required: true, requiredWhen: (a) => !forOne(a), when: (a) => !forOne(a), ask: "What is wrong with the charge?" },
    { key: "item", kind: "text", label: "What the fee is for (e.g. the garages)", about: "the one thing the separate fee was set up for, as a short noun phrase", requiredWhen: forOne, when: forOne, ask: "What is the fee supposed to pay for?" },
    { key: "promise", kind: "text", long: true, label: "What owners were told about it (e.g. A 2011 memo said it was strictly for the garages)", about: "what owners were told the fee was for, and when, in one sentence, if said", when: forOne },
    { key: "spent", kind: "text", long: true, label: "Where the money went, as far as you know (e.g. It has paid for roofs and paint, and no garage has been repaired)", about: "what the fee has been spent on or not spent on, in one sentence, if said", when: forOne },
    { key: "own", kind: "text", label: "What they now want you to pay for yourself (e.g. new garage doors)", about: "what these owners are now expected to buy or repair themselves, as a noun phrase, if said", when: forOne },
    { key: "changed", kind: "check", label: "They changed the declaration to move this fee into the general account", about: "true if the declaration or governing documents were changed to merge this fee into the general account", when: forOne },
    { ...STATE, required: false, ask: undefined, when: (a) => forOne(a) && a.changed === true },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit", when: (a) => forOne(a) && a.changed === true && typeof a.state === "string" && twoLaws(a.state) },
    ...SIGN,
  ],
  subject: (a) => (forOne(a) ? "Request: a fee only some homes pay" : "Request: a shared service charge"),
  second: (a) => (forOne(a) ? { title: "To the other owners who pay this fee", recipient: "The owners who pay the same fee", subject: "The separate fee we pay: what were you told it was for?", body: purposeFeeNeighbors(fee(a)), watch: false } : null),
  joint: (a) => (forOne(a) ? purposeFeeJointItems(String(a.item ?? "")) : []),
  // 信里已经要了的，AI 不用换个说法再要一遍。
  covers: (a) => (forOne(a) ? [/\b(?:who|responsib\w*)\b[^.]{0,60}\b(?:maintain|repair|replac)\w*/i, /\b(?:collected|spent|balance|accounting|ledger)\b/i, /\b(?:amendment|record(?:ed|ing))\b/i] : []),
  letter: (a) => (forOne(a) ? purposeFeeLetter(fee(a)) : sharedBillLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "" })),
};
