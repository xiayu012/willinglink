import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const freeLetter: ListedFeature = {
  id: "free-letter",
  title: "Write your own letter",
  what: "When no form fits: describe what happened and what you want in a few sentences and our AI assistant drafts a polite letter with specific requests and a written reply date, for you to edit and send; it can also write a notice to all owners.",
  example: "I want to write a short, warm thank-you note to our board president for organizing the holiday lights this year. My name is Rita Alvarez, 9 Pinecrest Court, Pinecrest Commons HOA, in Georgia.",
  href: "/#free-letter-preview",
  pickNote: "The fallback when no other tool clearly fits what they want to do.",
  hidden: true,
  audience: "both",
  order: 220,
};
