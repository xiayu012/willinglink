import { managementCompanyLetter, managementJointItems, MGMT_PROBLEMS } from "@/workers/gmail/management-company.mjs";
import { STATE } from "../common";
import { checks, choicesOf, lists, SIGN, texts, type FeatureManifest } from "../types";

// 管理公司不作为或想换掉（2026-12-16）。业主不能直接炒管理公司，那是董事会的权力；业主的杠杆是看合同、看钱、把续约或更换排上议程，再往上是首页已有的召开特别会议和罢免董事。
export const managementCompany: FeatureManifest = {
  id: "management-company",
  title: "Your management company is not doing its job",
  what: "Owners cannot fire a manager but the board can: ask the board in writing for the management contract, the fees and bank statements, and put the manager on the agenda; California owners get the statutes behind that right.",
  example: "I live in a condo in California, and our management company, Bayview Property Group, has ignored my emails about a leaking balcony drain since February 2024. Their contract with our board renews on December 31, 2025, and they keep raising fees without showing us any bank statements. My name is Luis Ortega, 1182 Harbor View Way, Unit 4, Seabreeze Condominium Association.",
  pickNote: "Not for an unanswered email or call; that is owner-request.",
  audience: "owner",
  card: { group: "money", button: "Hold the manager accountable", text: "Owners cannot fire a manager, but the board can. Ask the board in writing for the contract, the fees and bank statements, and put the manager's performance on the agenda. California owners get the statutes that give them that right." },
  steps: (a) => {
    const state = a.state;
    const condo = a.condo === true;
    return [
      { title: "The board directs the manager", text: "You cannot fire a manager yourself, but the board can, and the board answers to the owners. So we write to the board, not the manager." },
      { title: "See the contract and the money", text: state === "Florida" && !condo ? "Print the letter and send it by certified mail, return receipt requested. In Florida that is what starts the clock: no access within 10 business days means the failure is presumed willful, worth $50 a day for up to 10 days. We cite the statute." : state === "Texas" && !condo ? "Texas requires this request to go by certified mail to the address on the association's management certificate. Print the letter and send it that way. We cite the statute." : state === "California" ? "California owners can inspect executed contracts, bank statements, the check register and credit card statements, and the manager must have disclosed its owners and related businesses to the board. We cite it." : "We ask for the contract, the fees paid and the date it renews, and for the manager's performance to go on the next board agenda." },
      { title: "Let neighbors sign the same request", text: "The board is more likely to act when many homes ask. The button under the letter gives you a signing link to forward. One signature per home, with no comment box, so people sign only the request itself." },
      { title: "Still nothing?", text: "Call a special meeting or remove directors with the tools already on this page." },
    ];
  },
  ownWords: true,
  recipient: "Board emails",
  fields: [
    STATE,
    { key: "problems", kind: "choices", label: "What is wrong (tick all that apply)", about: "what is wrong with the management company", options: choicesOf(MGMT_PROBLEMS as Record<string, string>) },
    { key: "condo", kind: "check", label: "My home is in a condominium (not a townhome HOA).", labelFor: (a) => (a.state === "Texas" ? "My home is in a condominium (not a property owners' association)." : "My home is in a condominium (not a townhome HOA)."), about: "true if the home is a condominium", when: (a) => ["Florida", "Illinois", "Massachusetts", "Texas"].includes(String(a.state)) },
    { key: "company", kind: "text", exact: true, label: "Management company name", about: "management company name" },
    { key: "renewal", kind: "text", label: "When its contract ends or renews, if you know (e.g. June 30)", about: "only the date the contract ends or renews (June 30); leave it out if they did not give a date" },
    { key: "story", kind: "text", long: true, label: "What happened and what worries you", about: "what happened and what worries them about the manager or its contract, as the paragraph that opens the letter: first person, full sentences, every fact and figure they gave that matters to the board, nothing they did not say. It replaces the ticked reasons in the letter" },
    { key: "asks", kind: "text", long: true, label: "Anything else you ask the board to do (separate with semicolons)", about: "what else they want from the board beyond what the letter already asks (for example which contract terms to strike or renegotiate), each one starting with a verb, separated by semicolons" },
    ...SIGN,
  ],
  subject: "Request: the management agreement and fees",
  joint: (a) => managementJointItems(texts(a, "company", "renewal")),
  letter: (a) => managementCompanyLetter({ ...a, ...lists(a, "problems"), ...checks(a, "condo") }),
};
