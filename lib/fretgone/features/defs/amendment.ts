import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const amendment: ListedFeature = {
  id: "amendment",
  title: "Change your HOA’s rules",
  what: "Invite your neighbors to change your governing documents together.",
  href: "/amendment",
  audience: "owner",
  order: 120,
};
