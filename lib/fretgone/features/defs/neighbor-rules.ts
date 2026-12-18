import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const neighborRules: ListedFeature = {
  id: "neighbor-rules",
  title: "A neighbor is breaking the rules",
  what: "Noise, smoke, work at the wrong hours, renters, trash: a calm note to the neighbor, then a letter asking the board to enforce the rule.",
  href: "/#neighbor-rules-preview",
  audience: "owner",
  order: 200,
};
