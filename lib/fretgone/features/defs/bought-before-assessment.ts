import { BUYER_KIND_STATES, buyerAssessmentLetter, buyerCase, buyerLawFact, buyerRecipient, buyerRule } from "@/workers/gmail/buyer-assessment.mjs";
import { STATE } from "../common";
import { type Answers, SIGN, texts, type FeatureManifest } from "../types";

// 刚买房就收到摊派，而贷款、工程或摊派在买之前就有了（2026-12-23，r/fuckHOA 14rifyv）。先要到两件事：转售文件写没写、什么时候通过的；对上以后才说该谁担。
// 多半就该现任业主担的两种情况（文件写了、过户后才提出来）照实说，不出追讨的信，只问金额、期限和分期。
// 协会不给文件时走现成的 records；通过得合不合规矩是另一件事，走 assessment-increase。卖方欠着没付的会费走 account-dispute。
const asksKind = (a: Answers) => typeof a.state === "string" && (BUYER_KIND_STATES as string[]).includes(a.state);
const isCondo = (a: Answers) => asksKind(a) && a.condo === true;
const caseOf = (a: Answers) => buyerCase(texts(a, "papers", "timing"));
const toSeller = (a: Answers) => buyerRecipient(texts(a, "papers", "timing", "sendTo")) === "seller";
const canChoose = (a: Answers) => ["approved", "discussed"].includes(caseOf(a));

export const boughtBeforeAssessment: FeatureManifest = {
  id: "bought-before-assessment",
  title: "Just bought, and now an assessment",
  what: "You bought recently and the HOA wants a special assessment or a loan payoff that started before you owned the home. Find out whether it falls to you or the seller: ask the association for the resale papers it gave out for your sale and the dates it discussed and approved the charge, then write to the association or the seller about what the papers show.",
  example: "I closed on my condo at 88 Birch Hollow Road in Hartford, Connecticut on October 14, 2026. A month later the association told every owner to pay $9,400 to pay off a loan it took out in 2021. Nobody told me about the loan. Do I have to pay this or does the seller? I'm Dana Whitlock, Birch Hollow Condominium Association.",
  pickNote: "For a new owner facing a special assessment, loan payoff or project cost that began before they bought. Not for the seller's own unpaid dues or an old balance on the account; that is account-dispute.",
  audience: "owner",
  lawSwept: true,
  card: { group: "money", button: "Find out who owes it", text: "You just bought, and the HOA wants money for a loan or project from before your time. Get the two papers that settle whether it falls to you or the seller." },
  steps: (a) => {
    const c = caseOf(a);
    const fact = typeof a.state === "string" && c !== "yours" ? buyerLawFact(a.state, isCondo(a)) : "";
    return [
      { title: "Look at your closing papers", text: "Find the resale certificate, estoppel certificate or HOA statement. See whether it lists this assessment, or the loan or project behind it." },
      { title: "Ask the association for the dates", text: "The letter asks for the papers it gave out for your sale, and the minutes showing when this was first discussed and when it was approved." },
      { title: "Come back with the answers", text: "Pick what the papers show and the letter changes. If they ignore you, use “Get the HOA's rules, documents and financial records” on this site." },
      ...(fact ? [{ title: `In ${a.state}`, text: fact }] : []),
    ];
  },
  recipient: "Board and manager (or title company) emails",
  fields: [
    STATE,
    { key: "condo", kind: "check", when: asksKind, label: "My home is a condominium.", about: "true if the home is a condominium or condo unit" },
    { key: "papers", kind: "choice", label: "What do the resale papers from your purchase say?", about: "what the resale certificate, estoppel certificate or HOA statement from the purchase says about this assessment or the loan or project behind it; missing only if the person has looked at those papers and it is not there; unknown if they have not seen them or only say nobody told them", options: [{ id: "unknown", label: "I don't have them or haven't checked" }, { id: "listed", label: "They mention it" }, { id: "missing", label: "I checked, and it is not there" }] },
    { key: "timing", kind: "choice", label: "When was this assessment approved?", about: "approved if this assessment itself was approved before the closing; discussed if it was only talked about before the closing, or only the loan or project behind it existed then; after if everything started after the closing; otherwise unknown", options: [{ id: "unknown", label: "I don't know" }, { id: "approved", label: "Before I closed" }, { id: "discussed", label: "After, but the loan, project or talks came before I closed" }, { id: "after", label: "After, and it all started after I closed" }] },
    { key: "sendTo", kind: "choice", when: canChoose, label: "Who is this letter for?", about: "seller only when the person wants to write to the seller; association only when they want to write to the association; otherwise leave out", options: [{ id: "association", label: "The association" }, { id: "seller", label: "The seller, through the title company" }] },
    { key: "closingDate", kind: "text", exact: true, label: "Closing date (e.g. October 14, 2026)", about: "the date the purchase closed", required: true, ask: "What date did you close on the home?" },
    { key: "charge", kind: "text", label: "The charge (e.g. $9,400 to pay off a 2021 loan)", about: "the amount and what it is for, as a short phrase that can follow a colon, only what the person said", required: true, ask: "How much are they asking for, and what is it for?" },
    ...SIGN,
  ],
  defaults: { papers: "unknown", timing: "unknown" },
  subject: (a) => (toSeller(a) ? "HOA assessment from before our closing" : caseOf(a) === "yours" ? "Assessment: amount, due dates and payment terms" : "Assessment from before my purchase: records request"),
  note: (a) => {
    const c = caseOf(a);
    if (c === "yours") return a.papers === "listed"
      ? "The papers told the buyer about it, so it most likely falls to you. Check your purchase contract in case the seller agreed to pay it. This letter asks for the amount, the dates and a payment plan."
      : "It started after you closed, so it most likely falls to you as the current owner. This letter asks for the amount, the dates and a payment plan. If you doubt it was adopted properly, use “Question a dues increase”.";
    if (c === "ask") return null;
    if (toSeller(a)) return "Read your purchase contract first: it may say who pays assessments from before the closing. The seller may not have known, so the letter asks and does not accuse.";
    const rule = typeof a.state === "string" ? buyerRule(a.state, isCondo(a)) : null;
    if (c === "approved" && !rule?.law) return "We found no law here that limits a buyer to what the resale papers show, so the letter cites none. Your purchase contract may still put this on the seller: write to the seller too.";
    return c === "approved" ? "Attach the certificate or statement you received. Keep paying your regular dues meanwhile." : "A charge approved after you closed is usually the current owner's, even if it was discussed earlier. Your better question may be for the seller.";
  },
  letter: (a) => buyerAssessmentLetter({ ...texts(a, "state", "papers", "timing", "sendTo", "closingDate", "charge", "hoaName", "home", "name"), condo: isCondo(a) }),
};
