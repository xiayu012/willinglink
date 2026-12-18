import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const letters: ListedFeature = {
  id: "letters",
  title: "Free letters for every state",
  what: "All state-law letters in one place.",
  href: "/open",
  audience: "owner",
  order: 250,
};
