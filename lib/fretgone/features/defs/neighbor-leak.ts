import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const neighborLeak: ListedFeature = {
  id: "neighbor-leak",
  title: "Water from your neighbor's unit",
  what: "Water coming from the unit above or next door: a calm letter to the neighbor asking for their insurer and claim number, then a letter to the board.",
  href: "/#neighbor-leak-preview",
  audience: "owner",
  order: 190,
};
