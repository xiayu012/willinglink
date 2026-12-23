import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const neighborLetter: ListedFeature = {
  id: "neighbor-letter",
  title: "A friendly note to your neighbor",
  what: "Before involving the board: a calm, specific note to a neighbor about noise, smoke, trash, parking, pets or coming onto your yard, that keeps the peace and leaves a record.",
  example: "The yard at 2208 Oak Street next door has grown to knee height since May 1, and the weeds are spreading across the property line into my side yard. Section 4.2 of the covenants requires yards to be kept maintained. I'd like to keep this friendly and get it cleaned up before it becomes a board issue. My name is Carla Espinoza, 2210 Oak Street, Oak Grove Homeowners Association, in Denver, Colorado.",
  href: "/#neighbor-rules-preview",
  audience: "owner",
  order: 230,
};
