import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const evCharger: ListedFeature = {
  id: "ev-charger",
  title: "Get an EV charger approved",
  what: "Ask your board to approve an EV charger with a letter that accepts every condition your state lets the HOA set.",
  href: "/#ev-charger-preview",
  audience: "owner",
  order: 160,
};
