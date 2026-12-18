import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const freeLetter: ListedFeature = {
  id: "free-letter",
  title: "Write your own letter",
  what: "When no form fits: describe what happened and what you want in a few sentences and our AI assistant drafts a polite letter with specific requests and a written reply date, for you to edit and send; it can also write a notice to all owners.",
  example: "The landscaping company stopped mowing our common areas in April, and despite four phone calls and two emails since then, nobody from the management office has responded. I want the board to tell us in writing when the service will resume and who is responsible for the contract. I'd like a written reply by Friday, May 9. My name is Gordon Whitfield, 730 Lakeview Drive, Brandywine Lakes Association, in Newark, Delaware.",
  href: "/#free-letter-preview",
  pickNote: "The fallback when no other tool clearly fits what they want to do.",
  audience: "both",
  order: 220,
};
