import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const idr: ListedFeature = {
  id: "idr",
  title: "Start IDR (talk it out with the board)",
  what: "Request internal dispute resolution with your board.",
  example: "I'm Dana Whitfield, and I live at 418 Maple Ridge Court in Columbus, Ohio, in the Maple Ridge Homeowners Association. On March 3 the board denied my request to repaint my front door, and I'd like to start internal dispute resolution with the board before anything else happens. I think we can settle this if they'll sit down and talk it through with me.",
  href: "/#idr-preview",
  audience: "owner",
  order: 10,
};
