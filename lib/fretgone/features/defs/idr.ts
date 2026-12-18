import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const idr: ListedFeature = {
  id: "idr",
  title: "Start IDR (talk it out with the board)",
  what: "Request internal dispute resolution with your board.",
  href: "/#idr-preview",
  audience: "owner",
  order: 10,
};
