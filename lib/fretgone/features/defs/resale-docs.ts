import { DOCS, resaleDocsLetter } from "@/workers/gmail/resale-docs.mjs";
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
  title: "Selling? Get the HOA documents",
  what: "Selling and the HOA will not send the documents or the statement of what you owe: a written request that names your closing date and cites the state deadline where we have read it.",
  example: "I am selling my condo in Colorado, and closing is set for April 18, 2025 with buyer Jordan Reyes. The Summit Terrace Condominium Association has not sent the governing documents, the assessment statement or the current budget, and my title company needs them before closing. My name is Priya Naidu, 905 Aspen Ridge Road, Unit 12, Summit Terrace Condominium Association.",
  audience: "owner",
  card: { group: "approvals", button: "Selling? Get the HOA documents", text: "Closing soon and the HOA will not send the documents or the statement of what you owe? Send a written request that names your closing date. In California and Florida condominiums, the law gives the HOA a deadline, and we cite it." },
  steps: (a) => {
    const state = a.state;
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
    { key: "property", kind: "text", exact: true, label: "The home you are selling (address)", about: "the property address" },
    { key: "closingDate", kind: "text", label: "Closing date (e.g. January 15)", about: "the closing date" },
    { key: "buyerName", kind: "text", exact: true, label: "Buyer's name, if you want it in the letter", about: "the buyer's name" },
    ...SIGN,
  ],
  subject: "Request for HOA documents for the sale of my home",
  defaults: { docs: ["governing", "assessments"] },
  letter: (a) => resaleDocsLetter({ ...a, ...lists(a, "docs"), ...checks(a, "condo") }),
};
