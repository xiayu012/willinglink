import { assessmentPlan, budgetQuestion, planNotes } from "@/workers/gmail/special-assessment-rules.mjs";
import { addDays, fineToday } from "@/workers/gmail/fine-dispute.mjs";
import { human } from "@/workers/gmail/dates.mjs";
import { assessmentNoticeLetter, engineerLetter, quietOwnerLetter } from "@/workers/gmail/special-assessment-letter.mjs";
import { loanNotes } from "@/workers/gmail/loan-rules.mjs";
import { STATE } from "../common";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

/* 这一段特意不用 // 开头：// 注释会自动收给网站 AI 读，这段没给 jimmy 看过。
董事会这一侧：大修没钱，要向全体业主摊派（2026-12-23）。起因：r/HOA gy0g9g，伊州 8 户自管公寓的新会长要摊派 9000 美元修砌体，
上次修屋顶已把储备金用光，章程写要 67%，他分不清是到场的 67% 还是全体的 67%，怕投不过、楼接着坏。原来网站只能出一封给董事会的议案（board-proposal）。
信里要紧的三件：每户多少钱、哪天交；要多少票、按谁算、不投票算什么；不通过会怎样。各州规则和出处在 workers/gmail/special-assessment-rules.mjs，都读过条文；没读到的州只按他们自己的文件。
2026-12-23 加“协会贷款”付法（r/fuckHOA 1uy40cr，华州水井每户 18,500 美元、两个月内交，没投票；业主愿意分月还）：协会借、各户按月还，通知里写明最高借多少、利率、年限、每户每月多少、利息一共多少。借款本身的各州规则在 loan-rules.mjs。一户自选付法没做：贷款是协会一份，各户条款不同就不是同一笔摊派了。
信下面的表单替董事会跑到底：每户一条链接看自己那份、投票或打印签名票，按户计票，缴款信要过半数董事点头，到期前提醒、逾期通知、分期、收款账、花了多少的交代。 */
const n = (a: Answers, k: string) => Number(String(a[k] ?? "").replace(/[$,%\s]/g, "")) || 0;
const loan = (a: Answers) => a.pay === "loan";
const loanVote = (a: Answers) => loan(a) && a.loanDocs === "vote";
/** 没填年限先按 10 年算，只为让信有个样子；页面上标着必填。 */
const loanMonths = (a: Answers) => Math.min(360, Math.max(12, Math.round((n(a, "loanYears") || 10) * 12)));
export const planFor = (a: Answers) => assessmentPlan({
  state: String(a.state ?? ""), kind: a.condo === true ? "condo" : "hoa", total: n(a, "total"), other: n(a, "other"), budget: n(a, "budget"), homes: n(a, "homes"),
  improvement: a.improvement === true, docs: String(a.docs ?? ""), docsPct: n(a, "docsPct"), docsBase: String(a.docsBase ?? ""), quorumPct: n(a, "quorum"), docsEmergency: a.docsEmergency === true, docsNotice: n(a, "docsNotice"), structure: a.structure === true,
  reserves: n(a, "reserves"), ...(loan(a) ? { loan: { rate: n(a, "loanRate"), months: loanMonths(a) }, loanDocs: String(a.loanDocs ?? ""), loanPct: n(a, "loanPct"), loanBase: String(a.loanBase ?? "") } : {}),
});
const vote = (a: Answers) => a.docs === "vote";

const loanSteps = (a: Answers, p: ReturnType<typeof planFor>) => [
  { title: "Get a lender’s offer in writing", text: `Banks that lend to associations quote the rate, the term and the security they want. Use the highest figures they give you, because the board can sign for those terms or better ones. ${loanNotes({ ...a, state: String(a.state ?? ""), kind: a.condo === true ? "condo" : "hoa", total: n(a, "total"), reserves: n(a, "reserves"), budget: n(a, "budget"), loanPct: n(a, "loanPct") }, p).join(" ")}` },
  { title: p.mode === "board" ? "The board decides, after telling the owners" : p.mode === "approve" ? "Owners have to approve it" : "Owners can reject it", text: `One notice and one meeting cover the loan and the assessment that repays it. Give at least ${p.noticeMin} days before the meeting${p.noticeStated ? `, which ${p.noticeLaw} sets` : ""}. Every home sees its own monthly payment and how much of it is interest.` },
  { title: "Then sign, and collect each month", text: "After the vote, enter the lender’s final terms. The payment letter goes out once more than half of the directors approve it. You record a month in one step by ticking who has not paid, and we write to a home that falls behind. We do not hold the money." },
];

export const specialAssessmentVote: FeatureManifest = {
  id: "special-assessment-vote",
  title: "You are on the board: raise the money for a big repair",
  what: "For a board that needs a special assessment (reserves are short for a roof, masonry, a pool, a road). Writes the notice to all owners: what it is for, the total, each home's share, when it is due, how many votes it takes and whether that is counted against all homes or only those who vote, and what happens if it fails. The cost can also be covered by an association loan that every home repays monthly: the letter gives the amount, rate, term, each home's monthly payment and the total interest, and follows the state rules on borrowing. Then runs it: a private page for each home, votes or signed ballots counted per home, the payment letter once the directors approve, installments, reminders, past due notices, the payment record and a closing letter on what was spent. Knows the state rules on owner votes and emergencies.",
  example: "I'm Ann Lee, the new president of Oak Court Condominium in Illinois, 8 units, self-managed. We need $9,000 for tuck-pointing because mortar is falling out of the north wall, and a roof last year used up the reserves. Our declaration says a separate assessment needs 67% of the owners. If it fails, water gets into the walls. Checks go to our treasurer, and we would like it due March 1, 2027 in three monthly payments.",
  audience: "board",
  pickNote: "Only for a board member or manager raising money from all owners. An owner who was charged a special assessment uses assessment-increase; one owner behind on dues is board-dues-notice; an owner who wants the board to put something on the agenda uses board-proposal.",
  card: { group: "money", button: "Raise the money for a big repair", text: "Write the special assessment notice, then let us run it: each home's share, the vote counted by the right rule, payment dates, reminders and the account. You approve each letter." },
  steps: (a) => {
    const p = planFor(a);
    if (loan(a)) return loanSteps(a, p);
    const pct = p.mode === "board" ? "The board decides, after telling the owners" : p.mode === "approve" ? "Owners have to approve it" : "Owners can reject it";
    return [
      { title: pct, text: planNotes({ ...a, state: String(a.state ?? "") }, p).slice(0, 3).join(" ") },
      ...(a.engineer === true || a.emergency === true ? [{ title: "Split what cannot wait from the rest", text: "Ask the engineer or contractor for a short signed letter that names each urgent item and what happens if it waits. Put only those items and their cost in the emergency notice. Send the rest to all owners as a second assessment under the normal rule. If owners doubt the firm, ask a second engineer the same questions and share both answers." }] : []),
      { title: "Tell every home its own number", text: `Owners say yes to a share, a date and a reason, not to a total. Give at least ${p.noticeMin} days before the meeting${p.noticeStated ? `, which ${p.law} sets` : ""}.${p.mode === "approve" && p.base === "all" ? " Homes that do not vote count against you, so the real work is reaching them. We remind them and show you who is missing." : ""}` },
      { title: "If it cannot wait", text: p.emergency ? `${p.emergency.law ? `${p.emergency.law} lets the board act without the vote${p.emergency.only ? ` for ${p.emergency.only}` : " in an emergency"}.` : "The board may act first if your documents allow it."} Get an engineer or contractor to say so in writing, and use the money only for that.` : "We found no emergency shortcut in your state’s law. Check whether your documents have one, and get the danger in writing from an engineer." },
      { title: "Then collect it", text: "The payment letter goes out after more than half of the directors approve it. We remind each home before its dates, offer a payment plan before any late step, and keep the account. We do not hold the money." },
    ];
  },
  block: "assessment",
  recipient: "All owners’ emails",
  fields: [
    STATE,
    { key: "condo", kind: "check", label: "The community is a condominium.", about: "true if the community is a condominium (units in a building), false for houses in a homeowners' association" },
    { key: "project", kind: "text", label: "What the money is for (e.g. tuck-pointing the north wall)", required: true, ask: "What does the money need to pay for?", about: "the work the money pays for, a short noun phrase" },
    { key: "reason", kind: "text", long: true, label: "Why it is needed now", about: "why the work is needed now, as plain facts they gave" },
    { key: "ifNot", kind: "text", long: true, label: "What happens if it is not done", about: "what happens to the building or the owners if the work is not done, only what they said" },
    { key: "total", kind: "text", exact: true, label: "Total cost (e.g. 9000)", required: true, ask: "What does the work cost in total?", about: "the total cost in dollars, a plain number" },
    { key: "reserves", kind: "text", exact: true, label: "Amount coming from reserves, if any", about: "dollars from reserves toward this work, if said" },
    { key: "homes", kind: "text", exact: true, label: "Number of homes", required: true, ask: "How many homes are in the association?", about: "how many units or homes are in the association" },
    { key: "pay", kind: "choice", label: "How will owners pay for it?", options: [{ id: "own", label: "Each home pays its share, at once or in a few payments" }, { id: "loan", label: "The association takes a loan, and every home repays it monthly" }], about: "loan if they want the association to borrow the money and repay it from monthly assessments over years; own if each home pays its share directly. Leave empty if not said" },
    { key: "loanRate", kind: "text", exact: true, label: "Loan interest rate, percent a year, the highest you were quoted (e.g. 7)", when: loan, about: "the yearly interest rate of the association loan, a plain number, if said" },
    { key: "loanYears", kind: "text", exact: true, label: "Years to repay the loan (e.g. 10)", when: loan, about: "the length of the association loan in years, a plain number, if said" },
    { key: "loanSpend", kind: "text", long: true, label: "How the money will be spent, line by line (e.g. well drilling $310,000; pump and pipes $90,000)", when: loan, about: "how the borrowed money will be spent, item by item with amounts, only what they said" },
    { key: "loanDocs", kind: "choice", label: "What do your governing documents say about borrowing?", when: loan, options: [{ id: "vote", label: "Owners must vote to borrow" }, { id: "none", label: "The association may borrow and pledge its assessments without a vote" }, { id: "silent", label: "Nothing, or I am not sure" }], about: "vote if they said the documents ask for an owner vote to borrow; none if they said the documents let the board borrow and pledge or assign future assessments; silent if they do not say or are not sure" },
    { key: "loanPct", kind: "text", exact: true, label: "The percentage they ask for to borrow (e.g. 67). Leave empty for a simple majority", when: loanVote, about: "the percentage of owners or votes the documents require for borrowing, a plain number" },
    { key: "loanBase", kind: "choice", label: "That percentage is counted against", when: loanVote, options: [{ id: "all", label: "All homes" }, { id: "voting", label: "Only those who vote" }], about: "all if the borrowing clause counts all owners or all votes; voting if it counts only those present or the votes cast. Leave empty if they did not give the words" },
    { key: "docs", kind: "choice", label: "What do your governing documents say about a special (or separate) assessment?", options: [{ id: "vote", label: "Owners must vote" }, { id: "none", label: "The board may do it alone" }, { id: "silent", label: "Nothing, or I am not sure" }], about: "vote if they said the declaration or bylaws ask for an owner vote or a percentage; none if they said the documents let the board do it alone; silent if they do not say or are not sure" },
    { key: "docsPct", kind: "text", exact: true, label: "The percentage they ask for (e.g. 67). Leave empty for a simple majority", when: vote, about: "the percentage of owners or votes the documents require, a plain number" },
    { key: "docsBase", kind: "choice", label: "Counted against", when: vote, options: [{ id: "all", label: "All homes (“of the owners”, “of the total votes”)" }, { id: "voting", label: "Only those who vote (“of those present”, “of the votes cast”)" }], about: "all if the clause says of the owners, of the total votes, of the membership or of the ownership; voting if it says of those present, of votes cast or at a meeting with a quorum. Leave empty if they did not give the words" },
    { key: "quorum", kind: "text", exact: true, more: true, label: "Percentage of votes needed for a quorum, if your documents set one", when: vote, about: "quorum percentage from the documents, if said" },
    { key: "docsNotice", kind: "text", exact: true, more: true, label: "Days of notice your documents require before the owners’ meeting (e.g. 30)", about: "the number of days' notice the documents require for an owners' meeting on an assessment, a plain number, if said" },
    { key: "budget", kind: "text", exact: true, label: "The association’s yearly budget", labelFor: (a) => `The association’s total yearly budget. ${budgetQuestion(String(a.state ?? ""))}`, when: (a) => Boolean(budgetQuestion(String(a.state ?? ""))), about: "the association's total yearly budget or total yearly assessments in dollars, if said" },
    { key: "other", kind: "text", exact: true, more: true, label: "Other special assessments already charged this year, in total", about: "total dollars of other special assessments this year, if said" },
    { key: "improvement", kind: "check", more: true, label: "This adds something new or an upgrade. It is not a repair or replacement.", about: "true only if the work adds something that was not there or is an upgrade, not a repair" },
    { key: "emergency", kind: "check", more: true, label: "This is an emergency that cannot wait for a vote.", when: (a) => !loan(a), about: "true only if they said it is an emergency or a professional said there is an immediate danger" },
    { key: "emergencyWhy", kind: "text", long: true, more: true, label: "Why it cannot wait, why it was not foreseen, and which professional said so", when: (a) => a.emergency === true && !loan(a), about: "the facts that make it an emergency, only what they said" },
    { key: "docsEmergency", kind: "check", more: true, label: "Our governing documents let the board act alone in an emergency.", when: (a) => a.emergency === true && !loan(a), about: "true only if they said their documents have an emergency power" },
    { key: "structure", kind: "check", more: true, label: "A licensed engineer or architect has reported in writing that the building’s main load-bearing structure needs this work and what happens if it is put off.", when: (a) => a.emergency === true && a.state === "New Jersey" && !loan(a), about: "true only if they already have a written report from a licensed engineer or architect saying the load-bearing structure needs this work; never for leaks alone" },
    { key: "engineer", kind: "check", label: "An engineer or contractor has not yet said in writing what cannot wait. Ask them.", when: (a) => !loan(a), about: "true if an engineer, contractor or inspector has looked at the work and it is still unclear or disputed whether it is an emergency, or their written opinion on that is missing" },
    { key: "dueText", kind: "text", label: "First payment due (e.g. March 1, 2027)", about: "when the first payment is due, if said" },
    { key: "installments", kind: "text", exact: true, label: "Number of monthly payments (blank: one payment)", when: (a) => !loan(a), about: "number of monthly installments as a digit, if said" },
    { key: "howToPay", kind: "text", label: "How to pay (e.g. a check to the treasurer)", about: "how owners pay, if said" },
    { key: "contact", kind: "text", exact: true, label: "How owners can reach you", about: "an email or phone for questions, if said" },
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role, if said" },
    { key: "quiet", kind: "check", label: "One owner does not answer or will not pay. Write to them separately.", about: "true if they said one owner is silent, cannot be reached or refuses to pay" },
    { key: "fronts", kind: "check", label: "The association can pay that owner’s share first.", when: (a) => a.quiet === true, about: "true only if they said the association has enough to cover that owner's share for now" },
    ...SIGN.filter((f) => f.key !== "home"),
  ],
  // 通知是写给全体业主的，AI 想到的“请书面确认章程哪一条”是问董事会自己的，不接进去（2026-12-23，13or285 实测）。
  noAsks: true,
  second: (a) => a.quiet === true ? {
    title: "To the owner who has not answered", recipient: "That owner", subject: "Your share of the repair: can we talk?", watch: false,
    body: quietOwnerLetter({ ...texts(a, "project", "reason", "contact", "hoaName", "name", "role"), ...checks(a, "fronts"), total: n(a, "total"), reserves: n(a, "reserves"), homes: n(a, "homes") }, human(addDays(fineToday(), 14))),
  } : a.engineer === true && !loan(a) ? {
    title: "To the engineer: what cannot wait?", recipient: "The engineer or contractor who looked at it", subject: "Which work cannot wait? A short signed letter, please", watch: false,
    body: engineerLetter({ ...texts(a, "project", "reason", "contact", "hoaName", "name", "role", "state"), total: n(a, "total") }, human(addDays(fineToday(), 10))),
  } : null,
  subject: "Proposed special assessment",
  lawSwept: true,
  watch: false,
  note: (a) => {
    const p = planFor(a);
    if (loan(a) && (!n(a, "loanRate") || !n(a, "loanYears"))) return "Add the lender’s rate and years. Until then the monthly figures in the letter are only a sample over 10 years.";
    if (a.emergency === true && !loan(a) && !p.emergency) return "We found no emergency exception for this in your state, so the letter keeps the vote. Tick the box if your documents have one.";
    return vote(a) && !a.docsBase ? "We count the percentage against all homes because you have not said which words your documents use. If they say “of those present” or “of the votes cast”, change it." : null;
  },
  letter: (a) => assessmentNoticeLetter({
    ...texts(a, "project", "reason", "ifNot", "dueText", "howToPay", "contact", "hoaName", "name", "role", "emergencyWhy"), ...(loan(a) ? { loan: { rate: n(a, "loanRate"), months: loanMonths(a), spend: String(a.loanSpend ?? "").trim() } } : checks(a, "emergency")),
    total: n(a, "total"), reserves: n(a, "reserves"), homes: n(a, "homes"), installments: n(a, "installments"),
  }, planFor(a)),
};
