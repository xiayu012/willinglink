import { conflictJointItems, conflictNoticeLetter } from "@/workers/gmail/conflict-notice.mjs";
import { STATE_NOT_ASKED } from "../common";
import { checks, SIGN, type FeatureManifest } from "../types";

// 董事或管理公司和承包商有利益关系（2026-12-16，覆盖地图缺口六）。没有后台流程：业主从自己的邮箱发给董事会和物业。2026-12-23 加“董事自己收钱来管”（evmgzz）：表决前先谈好比价、合同、接替的人、两人签字；邻居能一起签。佛州公寓多一段读过原文的 §718.3027；其他州不写条文。
export const conflictNotice: FeatureManifest = {
  id: "conflict-notice",
  title: "A director or manager may profit from a contract",
  what: "A director's company, a relative or the manager's sister company doing the work: ask the board to disclose any interest and send the contract and every bid. Or a director wants to be paid to manage the association instead of the management company: ask for other quotes, a written agreement, a backup person and a second signer before the vote.",
  example: "In Illinois, our director Gary Stoltz's brother-in-law runs Northwind Roofing, which was awarded a $64,500 roof replacement contract at our condominium on August 18. I want the board to disclose any interest it has in that contract and send us the contract and every bid. I'm Angela Ruiz at 301 Lakeview Terrace Unit 4, Brookfield Condominium Association.",
  audience: "owner",
  card: { group: "board", button: "Ask about a conflict of interest", text: "A director's company, a relative, or the manager's sister company doing the work, or a director who wants to be paid to run the building? Ask the board in writing to disclose any interest and to send the contract and every bid. In a Florida condominium, the law also sets a vote and lets owners cancel the contract." },
  steps: (a) => {
    const state = a.state;
    return [
      { title: "Ask the board to say it on the record", text: "Ask whether any director, relative or the manager has an interest in the vendor, and for the contract and every bid." },
      { title: state === "Florida" ? "Florida has a process for this" : state === "Illinois" ? "Illinois lets owners vote on the contract" : state === "Arizona" ? "Arizona: an undeclared conflict voids the contract" : "Ask for it on the agenda", text: state === "Arizona" ? "For a planned community (not a condominium): a director who, or whose close relative, would benefit from a contract must declare the conflict in an open board meeting before the board discusses it, and a contract made without that is void. We cite it. Tick the box below if your home is a condominium: that law is different and we have not cited it." : state === "Illinois" ? "For a common interest community association (765 ILCS 160): a contract with a board member's own business, or one a close relative owns a quarter or more of, needs notice to members within 20 days, and 20% of members can petition for a vote to approve or reject it. We cite it. Tick the box below if your home is a condominium: that law is different and we have not cited it." : state === "Florida" ? "In Florida, a board that contracts with a director's own business must disclose it in the minutes and approve it by two-thirds of the directors present, and owners can vote to cancel the contract. We cite the homeowners' association law, or the condominium law if you tick the box below." : "Ask for the contract to be put on the next meeting agenda, with the documents attached." },
    ];
  },
  recipient: "Board and manager emails",
  fields: [
    STATE_NOT_ASKED,
    { key: "condo", kind: "check", label: "My home is in a condominium (not a townhome HOA).", about: "true if the home is a condominium", when: (a) => a.state === "Florida" || a.state === "Illinois" || a.state === "Arizona" },
    { key: "self", kind: "check", label: "A board member wants to be paid to manage the association.", about: "true if a director openly offers to do the management work for pay, or already does; false if a company or relative is involved" },
    { key: "director", kind: "check", label: "I am on the board myself.", about: "true if the sender is a director or officer of the association" },
    { key: "work", kind: "text", label: "What the work or contract is (e.g. the roof replacement)", about: "the work or contract" },
    { key: "vendor", kind: "text", exact: true, label: "The company (e.g. Top Roofing LLC)", about: "the vendor's name" },
    { key: "amount", kind: "text", exact: true, label: "Amount, if you know it (e.g. $120,000)", about: "the contract amount, a plain number" },
    { key: "connection", kind: "text", label: "The connection you have heard of (e.g. the owner of the company is the president's brother)", about: "how the director or manager is connected to the vendor, in the person's words; only the connection, no other dispute with that director", required: true, ask: "Who is connected to the contractor or vendor, and how?" },
    ...SIGN,
  ],
  subject: (a) => (a.self === true ? "Before we vote: a board member as paid manager" : "Request: any connection between the board or manager and this vendor"),
  joint: (a) => conflictJointItems(checks(a, "self")),
  letter: (a) => conflictNoticeLetter({ ...a, ...checks(a, "condo", "self", "director") }),
};
