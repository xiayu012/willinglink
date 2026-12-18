import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const ownerRequest: ListedFeature = {
  id: "owner-request",
  title: "Get your manager to answer",
  what: "Calls and emails ignored? Email them with us copied; no answer in 2 business days and your AI assistant calls their office.",
  example: "I'm Janet Fowler at 73 Sycamore Court in Richmond, Virginia, in the Sycamore Court Townhomes Association. I've emailed and called our property manager, Lisa Carter, about a broken gate that's been unrepaired since July 9, and nobody has responded. I'd like my email sent to her office with a copy to me, and if there's no answer in two business days, please have someone call her office.",
  href: "/#follow-up-preview",
  pickNote: "Only when someone is not answering the person.",
  audience: "owner",
  order: 130,
};
