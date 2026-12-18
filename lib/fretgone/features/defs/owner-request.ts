import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const ownerRequest: ListedFeature = {
  id: "owner-request",
  title: "Get your manager to answer",
  what: "Calls and emails ignored? Email them with us copied; no answer in 2 business days and your AI assistant calls their office.",
  href: "/#follow-up-preview",
  pickNote: "Only when someone is not answering the person.",
  audience: "owner",
  order: 130,
};
