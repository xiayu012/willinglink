import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const inspection: ListedFeature = {
  id: "inspection",
  title: "Visual inspection",
  what: "Photograph anything in question, add the HOA rule, and see what the evidence supports.",
  href: "/inspection",
  audience: "owner",
  order: 80,
};
