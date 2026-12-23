import { billingYearJoint, billingYearLetter, billingYearNeighbors } from "@/workers/gmail/billing-year.mjs";
import { STATE_NOT_ASKED } from "../common";
import { type Answers, type FeatureManifest, SIGN, texts } from "../types";

// 改缴费日期，把已经付过的几个月又收一次（2026-12-23 读帖 1pztt9d）。两边的道理、按天怎么算，见 billing-year.mjs。
const facts = (a: Answers) => ({ ...texts(a, "state", "amount", "paidThrough", "newStart", "reason", "proof", "hoaName", "name", "home"), condo: a.homeKind === "condo" });

export const billingYear: FeatureManifest = {
  id: "billing-year",
  title: "The new HOA billing dates make you pay twice",
  what: "The association moves dues to a new billing date and the new bill covers months you already paid for. One letter to the board agrees to one date for every home, works out the days and dollars already paid, and asks for one short bill for the change. A note helps neighbors find the date their own home is paid through, and they can sign the same request.",
  example: "We are 200 homes in Florida. Each home pays its yearly dues on the date it was first sold, and my bill says June 2026 through June 2027. Now the HOA wants everyone to pay in January. They say we were really paying for the year before, so I would owe the full year again in January. Can they double bill us just by changing the dates?",
  pickNote: "When dues move to another due date, a calendar year or another billing cycle and owners would pay again for time already covered. Not for a higher amount (assessment-increase) or a payment that was lost or put on the wrong charge (account-dispute).",
  audience: "owner",
  card: { group: "money", button: "Billing dates changed", text: "New billing dates that charge you again for months you paid? Ask for one short bill that starts where your paid time ends." },
  steps: [
    { title: "Find two papers", text: "Your last bill, with the dates it covers, and the closing statement from when you bought. The line that divides the dues between you and the seller shows which months were already paid." },
    { title: "Send the letter before the new bill is due", text: "Attach a copy of the bill. The board may simply have missed this, and it is easier to fix before 200 payments come in." },
    { title: "Ask the neighbors for one date each", text: "Send the note and share the link to sign. The date each home is paid through is all the board needs for a fair list." },
    { title: "Pay the part that is not in dispute, on time", text: "Say in writing which days the payment covers. Holding back everything can bring late fees and a lien. If the board will not move and the amount is small, some owners pay the rest marked as disputed and ask a small claims court for it back." },
  ],
  recipient: "Every director and the manager",
  fields: [
    STATE_NOT_ASKED,
    { key: "paidThrough", kind: "text", exact: true, label: "The date your last payment covers you through (e.g. June 30, 2027)", about: "the last day covered by dues already paid, as month day year; month and year if no day was said", required: true, ask: "Through which date does your last bill say you are paid?" },
    { key: "newStart", kind: "text", exact: true, label: "The day the new billing year starts (e.g. January 1, 2027)", about: "the first day of the new common billing year, as month day year; January 1 of the coming year if they said it moves to January" },
    { key: "amount", kind: "text", label: "Dues for one year (e.g. $1,200)", about: "the yearly dues in dollars, only if said; if dues are paid in parts, the total for one year" },
    { key: "proof", kind: "text", long: true, label: "What shows it, in a sentence (e.g. My bill says June 2026 through June 2027)", about: "what shows which period was paid, such as the wording of the bill or closing statement, in one sentence in the first person" },
    { key: "reason", kind: "text", long: true, label: "The explanation the HOA gave, in a sentence (e.g. The payments were for the six months before the bill)", about: "the association's explanation for billing the months again, in one sentence, if said" },
    ...SIGN,
  ],
  subject: "Billing date change: please credit the months already paid",
  joint: billingYearJoint,
  second: (a) => ({ title: "To your neighbors: find the date you are paid through", recipient: "Your neighbors", subject: "Check your HOA bill before the date changes", body: billingYearNeighbors(facts(a)), watch: false }),
  covers: () => [/\b(?:paid through|already paid|prorat\w*|credit)\b/i, /\b(?:minutes|vote|agenda)\b/i],
  letter: (a) => billingYearLetter(facts(a)),
};
