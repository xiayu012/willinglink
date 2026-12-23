import { assessmentIncreaseLetter, budgetTableLetter, increasePercent } from "@/workers/gmail/assessment-increase.mjs";
import { citedStates } from "@/workers/gmail/owner-powers.mjs";
import { STATE } from "../common";
import { type Answers, checks, SIGN, texts, type FeatureManifest } from "../types";

// 会费涨得离谱、突然来一笔特别摊派（2026-12-16，覆盖地图“部分覆盖”里最大的一块）。没有后台流程：业主从自己的邮箱发给董事会和物业。加州多一段读过原文的 §5605、§5610；华盛顿、科罗拉多、罗得岛、犹他的业主可以直接否决预算，指向首页另一个功能。
// 业主可以在会上否决预算的州（owner-powers.mjs 里读过原文的那几个）：第二步的说法不一样。
const rejectStates = citedStates("reject-budget") as string[];
const regular = (a: Answers) => a.kind !== "special" && a.kind !== "share" && a.kind !== "explain";

export const assessmentIncrease: FeatureManifest = {
  id: "assessment-increase",
  title: "Dues jumped or a special assessment landed",
  what: "Ask the board in writing for the budget, the notice, the meeting minutes and the rule behind a big dues increase or a special assessment; California owners get the statute that limits big jumps. Also when nothing went up but the budget and the reserve do not add up for them: a friendly letter asks for a year by year table. Also when each home's share of the dues is calculated differently from what the documents say.",
  example: "Our regular dues went from $285 to $410 per month this year, and the board also levied a $1,200 special assessment on March 1 for parking structure repairs. I live in California and want the budget, the notice, the minutes and the rule behind both charges, including the statute that limits big jumps. I'm Lena Ortiz at 808 Redwood Terrace, Cypress Hollow HOA.",
  audience: "owner",
  card: { group: "money", button: "Question a dues increase", text: "Ask the board in writing for the budget, the notice, the meeting minutes and the rule that allows it. In California, a big jump needs a member vote, and we cite it." },
  steps: (a) => {
    const state = a.state;
    if (a.kind === "share") return [
      { title: "Find your share in the documents", text: "It is usually a table or a formula in the declaration or bylaws: square footage, a percentage, or equal shares. Say what it says and what you are charged." },
      { title: "Ask the board to compare", text: "The letter asks for the section, the calculation, and what happens from now on and with past payments. Keep paying while they look into it." },
    ];
    if (a.kind === "explain") return [
      { title: "Ask for one table", text: "Five years of the reserve: what it held, what owners paid in, what was spent, what was left. Most confusion about a budget ends there." },
      { title: "Compare it with the reserve study", text: "A large balance can be right when private roads or roofs will need replacing. The study shows how much is needed and when." },
    ];
    return [
      { title: "Ask for the numbers behind it", text: "The budget, the notice, the minutes of the meeting that adopted it, and the rule that allows it." },
      { title: state === "California" ? "California limits big jumps" : state === "Florida" ? "Florida requires notice before the board votes" : rejectStates.includes(String(state)) ? "Your state lets owners vote a budget down" : "Ask for the authority", text: state === "California"
                  ? "A regular increase of more than 20 percent, or special assessments above 5 percent of the budget, needs a member vote, with emergency exceptions. We cite it." : state === "Florida" ? "For a homeowners' association (chapter 720): the meeting notice must say assessments will be considered, and a special assessment needs written notice to owners at least 14 days before the meeting. We cite it. Condominiums fall under a different chapter that we have not cited."
                  : rejectStates.includes(String(state))
                    ? "Owners can reject the budget at a meeting. Use \"Reject your HOA's budget\" on this page."
                    : "We ask for the provision of your governing documents that authorizes it." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "kind", kind: "choice", label: "What is it?", about: "regular if regular dues went up; special if it is a special assessment; explain if no charge went up and they only want to understand the budget, the reserve balance or how a yearly charge is shown; share if the person says their home is charged a different share than the governing documents set (square footage, percentage, unit size)", options: [{ id: "regular", label: "A big increase in my regular dues" }, { id: "special", label: "A special assessment" }, { id: "share", label: "My share is not what our documents say" }, { id: "explain", label: "Nothing went up, but I cannot follow the budget or the reserve" }], required: true, ask: "Did your regular dues go up, is it a special assessment, or is your share calculated wrong?" },
    { key: "share", kind: "text", long: true, label: "What the documents say, and what you are charged (e.g. the bylaws use square footage, but we are charged by bedrooms)", about: "what the governing documents say about this home's share and how it is charged instead, in one or two sentences", when: (a) => a.kind === "share" },
    { key: "facts", kind: "text", long: true, label: "What you see in the numbers (e.g. the reserve was $46,000 in 2021 and is over $100,000 now)", about: "the amounts and years they saw in the budget and the reserve that do not add up for them, one or two sentences, only what they said", when: (a) => a.kind === "explain" },
    { key: "oldAmount", kind: "text", exact: true, label: "What you paid before (a number, e.g. 300)", about: "what this home itself paid before the rise, a plain number; never what other homes pay", when: regular },
    { key: "newAmount", kind: "text", exact: true, label: "What they now charge (a number, e.g. 390)", about: "regular dues now, a plain number", when: regular },
    { key: "period", kind: "text", exact: true, label: "Per what (e.g. month)", about: "per what, for example month", when: regular },
    { key: "special", kind: "text", exact: true, label: "The special assessment amount (a number, e.g. 6000)", about: "the special assessment amount, a plain number", when: (a) => a.kind === "special" },
    { key: "needsVote", kind: "check", label: "Our documents say the owners must vote on this (I will look for the vote).", about: "true only if the person says the governing documents or bylaws require an owner vote for this charge", when: (a) => a.kind !== "share" && a.kind !== "explain" },
    ...SIGN,
  ],
  subject: (a) => (a.kind === "explain" ? "Question: how the reserve is shown in our budget" : a.kind === "share" ? "Request: how each home's share of the dues is calculated" : "Request: the basis for the assessment increase"),
  // 章程要投票的，信同时给全体业主，回复全部由我们计数。
  watch: (a) => (a.needsVote && a.kind !== "share" && a.kind !== "explain" ? "group" : true),
  defaults: { kind: "regular" },
  note: (a) => {
    if (a.kind === "share" || a.kind === "explain") return null;
    if (!regular(a)) return "Check your own condo or home policy for “loss assessment” coverage and call your insurer now. It may pay part of a special assessment that comes from damage or a claim.";
    const pct = increasePercent(a.oldAmount, a.newAmount);
    return pct === null ? null : `That is an increase of ${pct}%.`;
  },
  letter: (a) => a.kind === "explain" ? budgetTableLetter(texts(a, "facts", "hoaName", "name", "home")) : assessmentIncreaseLetter({ ...a, kind: a.kind === "special" || a.kind === "share" ? a.kind : "regular", ...checks(a, "needsVote") }),
};
