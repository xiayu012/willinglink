import { blockedLoanLetter, COVER_PROBLEMS, DOCS, REFUSALS, resaleDocsLetter } from "@/workers/gmail/resale-docs.mjs";
import { STATE } from "../common";
import { checks, choicesOf, lists, SIGN, type FeatureManifest } from "../types";

// 卖房、贷款要 HOA 的文件和结算单（2026-12-16，覆盖地图缺口二）。没有后台流程：业主从自己的邮箱发给董事会和物业。加州（§4530）和佛州公寓（§718.116(8)）有读过原文的期限，其他州只写成交日期和请求日期。
// 页面上给人看的选项文字（信里的写法在 resale-docs.mjs 的 DOCS，编号相同）。
const LABELS: Record<string, string> = {
  governing: "Governing documents (declaration or CC&Rs, bylaws, rules)",
  assessments: "Statement of assessments, unpaid amounts, fines and fees on my account",
  budget: "Budget, reserve study and financial statements",
  violations: "Unresolved violation notices",
  insurance: "Summary of the association's insurance",
  minutes: "Board meeting minutes for the past 12 months",
  lender: "The lender's questionnaire (I will attach it)",
};

export const resaleDocs: FeatureManifest = {
  id: "resale-docs",
  title: "Selling? Get the HOA documents, or fix a loan the building blocks",
  what: "Selling and the HOA will not send the documents or the statement of what you owe: a written request that names your closing date and cites the state deadline where we have read it. If a lender refused the loan because of the association (low reserves, delinquencies, insurance, a lawsuit, open repairs, or a Fannie Mae or Freddie Mac list nobody explains), a letter to the board and all owners to get it fixed.",
  example: "I am selling my condo in Colorado, and closing is set for April 18, 2025 with buyer Jordan Reyes. The Summit Terrace Condominium Association has not sent the governing documents, the assessment statement or the current budget, and my title company needs them before closing. My name is Priya Naidu, 905 Aspen Ridge Road, Unit 12, Summit Terrace Condominium Association.",
  pickNote: "Only for someone selling or refinancing their own home: never for a director, trustee or board member asking about reserves or lending rules (use board-proposal), and never say a loan was refused unless they said so. Also first when a buyer or owner cannot get a loan because of the building (Fannie Mae or Freddie Mac ineligible, not warrantable): its letter already goes to the board and every owner and counts who else is affected.",
  audience: "owner",
  card: { group: "approvals", button: "Sale or refinance held up?", text: "Selling and the HOA will not send the documents or the statement of what you owe? Send a written request that names your closing date. Lender refused your sale or refinance because of the association? Ask the board and every owner to fix it." },
  steps: (a) => {
    const state = a.state;
    if (a.refused)
      return [
        { title: "Get the refusal in writing", text: "Ask the lender to name the exact requirement the association fails. That sentence is what the board has to fix." },
        { title: "Send it to the board and every owner", text: "One lender refusing one loan means the next seller or refinancer is stuck too. Add the owners' addresses; we count who replies." },
        ...(a.refused === "insurance" ? [{ title: "Get the insurance agent's answer in writing", text: "Whether it was the market or a gap in coverage, the agent's records settle it: who was asked, who declined and why, and the earliest date replacement cost coverage can start. Give that page to the lender who refused." }] : []),
      ];
    return [
      { title: "Ask in writing, before closing", text: "Your buyer, lender and title company need the HOA's documents and a statement of what you owe." },
      { title: state === "California" ? "10 days" : state === "Florida" ? "10 business days" : state === "Illinois" ? "10 business days (condominium)" : state === "Texas" ? "10 business days (owners' association)" : "A date before closing", text: state === "California" ? "California requires the association to deliver them within 10 days of a written request." : state === "Florida" ? "A Florida association, condominium or HOA, must issue the estoppel certificate within 10 business days of a written request." : state === "Illinois" ? "An Illinois condominium must furnish the resale information within 10 business days of a written request." : state === "Texas" ? "A Texas property owners' association must deliver the resale certificate and documents by the 10th business day after a written request. Condominiums have their own rule, which we have not read." : "We put your closing date in the letter and ask for the documents by a date before it." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE,
    { key: "condo", kind: "check", label: "My home is in a condominium (not a townhome HOA).", labelFor: (a) => (a.state === "Texas" ? "My home is in a condominium (not a property owners' association)." : "My home is in a condominium (not a townhome HOA)."), about: "true if the home is a condominium", when: (a) => ["Florida", "Illinois", "Texas"].includes(String(a.state)) },
    { key: "docs", kind: "choices", label: "What do you need?", about: "which documents the seller wants", options: choicesOf(Object.fromEntries(Object.keys(DOCS as Record<string, string>).map((k) => [k, LABELS[k] ?? k]))) },
    { key: "refused", kind: "choice", label: "Did a lender refuse the loan because of the association? (optional)", about: "only if they told you a lender already refused or will not fund a loan (a warning that it might happen does not count) and it is because of something about the association: reserves, delinquency, insurance, lawsuit, questionnaire, repairs, fha, or list when the building is on a Fannie Mae, Freddie Mac or lender ineligible list and the reason is not known", options: choicesOf(Object.fromEntries(Object.entries(REFUSALS as Record<string, string[]>).map(([k, v]) => [k, v[0]]))) },
    { key: "cover", kind: "choice", label: "What is wrong with the association's insurance, if you know?", about: "only if a lender refused because of the association's insurance and they said what is wrong with it: cashvalue when it pays only actual cash value or is not replacement cost, lapsed when it was not in force for a time, both when both; leave empty otherwise", options: choicesOf(COVER_PROBLEMS as Record<string, string>), when: (a) => a.refused === "insurance" },
    { key: "property", kind: "text", exact: true, label: "The home you are selling (address)", labelFor: (a) => (a.refused ? "Your home (address)" : "The home you are selling (address)"), about: "the property address" },
    { key: "closingDate", kind: "text", label: "Closing date (e.g. January 15)", about: "the closing date" },
    { key: "buyerName", kind: "text", exact: true, label: "Buyer's name, if you want it in the letter", about: "the buyer's name" },
    ...SIGN,
  ],
  subject: (a) => (a.refused ? "A lender refused a loan because of our association" : "Request for HOA documents for the sale of my home"),
  // 贷款被拒时信同时发给全体业主，回复全部由我们计数。
  watch: (a) => (a.refused ? "group" : true),
  defaults: { docs: ["governing", "assessments"] },
  letter: (a) =>
    a.refused
      ? blockedLoanLetter({ ...a, refused: String(a.refused) })
      : resaleDocsLetter({ ...a, ...lists(a, "docs"), ...checks(a, "condo") }),
};
