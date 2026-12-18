import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const changeRequest: ListedFeature = {
  id: "change-request",
  title: "Get a change to your home approved",
  what: "Ask the board to approve a fence, an exterior change, an air conditioner, solar panels, a dryer vent, an internet line, security screens or an assistance animal, with a disability accommodation option.",
  href: "/#change-request-preview",
  audience: "owner",
  order: 210,
};
