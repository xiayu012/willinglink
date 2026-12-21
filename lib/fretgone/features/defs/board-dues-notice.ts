import { boardDuesNoticeLetter } from "@/workers/gmail/board-dues-notice.mjs";
import { SIGN, type FeatureManifest } from "../types";

// 董事会这一侧：给逾期业主的礼貌提醒（2026-12-17，抽检发现的缺口）。没有后台流程、不引法条：只要求开发商书面说明移交的安排，并索要业主有权看的基本文件；业主从自己的邮箱发。
export const boardDuesNotice: FeatureManifest = {
  id: "board-dues-notice",
  title: "You are on the board: remind an owner about unpaid dues",
  what: "A courteous first notice from a board member or manager to an owner behind on dues: amount and period, how to pay, a payment plan, proof of payment if the records are wrong; no threats and no law.",
  example: "Hi Carol, our records show $230 unpaid for July 1 through September 30 on your unit at 14 Maple Crossing. You can pay by check to the address on your statement or through the owner portal, and if these records are wrong, send me your proof of payment and we will correct them. We can also set up a payment plan if that helps, and you can reach me at treasurer@cedarpointehoa.org or 503-555-0142. Robert Kim, Treasurer, 90 Cedar Pointe Way, Cedar Pointe HOA.",
  audience: "board",
  card: { group: "money", button: "Write the reminder", text: "Write a courteous first notice with the amount and period, how to pay, an offer of a payment plan and a request for proof of payment if the owner thinks the records are wrong. It threatens nothing and cites no law." },
  steps: [
    { title: "A courteous reminder first", text: "The letter states the amount and period, how to pay, offers a payment plan and asks for proof of payment if the owner thinks the records are wrong, with 14 days to answer." },
    { title: "No threats, no law", text: "It does not mention liens or lawyers and cites no law: it only says the board would rather settle this together before any further step under the governing documents. Check your documents and state rules before taking that further step." },
    { title: "Keep a record", text: "Send it from your own email, which keeps a dated record of the notice." },
  ],
  recipient: "Owner email",
  fields: [
    { key: "owner", kind: "text", exact: true, label: "The owner's name, if you want it on the letter", about: "the owner's name, if said" },
    { key: "unit", kind: "text", exact: true, label: "The owner's unit or address", about: "the owner's unit or address, if said" },
    { key: "amount", kind: "text", exact: true, label: "Amount unpaid (e.g. 1800)", about: "the amount unpaid as they said it: a plain number for one total, or with its words if it is per month (180 each). Copy it, do not add it up" },
    { key: "period", kind: "text", label: "For what period (e.g. the last twelve months)", about: "for what period, if said" },
    { key: "howToPay", kind: "text", label: "How to pay (e.g. by check to the HOA office or through the portal)", about: "how the owner can pay, if said" },
    { key: "contact", kind: "text", exact: true, label: "How the owner can reach you (an email or phone)", about: "how the owner can reach the board, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Treasurer)", about: "the sender's role such as Treasurer, if said" },
  ],
  subject: "Reminder: unpaid assessments",
  letter: (a) => boardDuesNoticeLetter({ ...a }),
};
