import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const boardSeats: ListedFeature = {
  id: "board-seats",
  title: "Fill empty board seats",
  what: "Too few directors or a deadlocked board: invite neighbors and ask the board to appoint them.",
  example: "I'm Maria Sanchez at 1909 Brightwater Lane in Raleigh, North Carolina, and I'm an owner in the Brightwater Commons HOA. We only have two directors left out of the required three, and on April 5 the board deadlocked on the budget vote. I'd like to invite neighbors who are willing to serve and ask the board to appoint them to the empty seats.",
  href: "/#board-seats-preview",
  audience: "both",
  order: 110,
};
