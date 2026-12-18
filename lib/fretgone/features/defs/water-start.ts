import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const waterStart: ListedFeature = {
  id: "water-start",
  title: "Water coming in? Start here",
  what: "Not sure whose problem water coming in is? Say where it comes from, and we point you to the right letter.",
  href: "/#water-start-preview",
  audience: "owner",
  order: 180,
};
