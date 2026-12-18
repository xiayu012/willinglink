import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const groupAction: ListedFeature = {
  id: "group-action",
  title: "Do it together with your neighbors",
  what: "Owners acting together: invite neighbors, ask a lawyer to advise the group and tell the lender early (dissolving or changing the HOA), or sign one joint letter to the board; each from your own email.",
  href: "/#group-action-preview",
  pickNote: "Only when they talk about acting together with other owners.",
  audience: "both",
  order: 240,
};
