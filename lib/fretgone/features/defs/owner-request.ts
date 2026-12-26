import { ownerRequestLetter } from "@/workers/gmail/owner-request-letter.mjs";
import { STATE } from "../common";
import { SIGN, type FeatureManifest } from "../types";

// 让物业回话。2026-12-19 从手写页面改成说明书功能，AI 在聊天和邮件里也能写这封信。
// 主题带 [FG-FU-…]、抄送我们：两个工作日没回，助理打物业办公室座机（workers/gmail/follow-up.mjs）。只有业主写了办公电话才会打。
export const ownerRequest: FeatureManifest = {
  id: "owner-request",
  title: "Get your manager to answer",
  what: "Calls and emails ignored? Email them with us copied; no answer in 2 business days and your AI assistant calls their office.",
  example: "I'm Janet Fowler at 73 Sycamore Court in Richmond, Virginia, in the Sycamore Court Townhomes Association. I've emailed and called our property manager, Lisa Carter, about a broken gate that's been unrepaired since July 9, and nobody has responded. I'd like my email sent to her office with a copy to me, and if there's no answer in two business days, please have someone call her office.",
  pickNote: "Only when someone is not answering the person.",
  audience: "owner",
  order: 130,
  card: { group: "board", button: "Get your manager to answer", text: "Calls and emails ignored? Email your manager from here. If there is no reply in 2 business days, our AI calls their office and tells you what they said." },
  steps: [
    { title: "Email your manager", text: "Put the manager's email first and add the board if you like. They reply to you directly." },
    { title: "No reply in 2 business days", text: "If you gave their office phone, our AI assistant calls the office and emails you what they said. Keep the copy to contact@fretgone.com so it can." },
  ],
  // 两个工作日没回要代打电话：标题里的案号和办公电话只有代码起的这封信才带。
  block: "office-call",
  recipient: "Manager email first, then the board (optional)",
  fields: [
    STATE,
    { key: "request", kind: "text", long: true, label: "What you need, and by when", about: "in one short sentence, what the person wants the manager or management company to do or answer, and by when if said; not the whole story", required: true, ask: "What did you ask the manager for, and by when do you need it?" },
    { key: "phone", kind: "text", exact: true, label: "Their office phone (our AI calls it if they stay silent)", about: "the management office phone number, only if the person typed it" },
    { key: "asked", kind: "text", label: "When you asked before (e.g. by email on March 3 and by phone last week)", about: "only when and how they asked before (by email on Nov 2 and Nov 20), not what they asked for" },
    ...SIGN,
  ],
  // 格式由收信程序认（isDirectOpening），别改。
  subject: (a, ref) => (ref && a.state ? `Owner request — ${a.state} [FG-FU-${ref}]` : "Owner request"),
  cc: "contact@fretgone.com",
  watch: false,
  letter: ownerRequestLetter,
};
