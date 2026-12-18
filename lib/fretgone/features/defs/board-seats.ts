import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const boardSeats: ListedFeature = {
  id: "board-seats",
  title: "Fill empty board seats",
  what: "Too few directors or a deadlocked board: invite neighbors and ask the board to appoint them.",
  href: "/#board-seats-preview",
  audience: "both",
  order: 110,
};
