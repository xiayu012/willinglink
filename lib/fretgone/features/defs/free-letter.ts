import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const freeLetter: ListedFeature = {
  id: "free-letter",
  title: "Write your own letter",
  what: "When no form fits: describe what happened and what you want in a few sentences and our AI assistant drafts a polite letter with specific requests and a written reply date, for you to edit and send; it can also write a notice to all owners.",
  href: "/#free-letter-preview",
  pickNote: "The fallback when no other tool clearly fits what they want to do.",
  audience: "both",
  order: 220,
};
