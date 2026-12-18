import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const neighborLetter: ListedFeature = {
  id: "neighbor-letter",
  title: "A friendly note to your neighbor",
  what: "Before involving the board: a calm, specific note to a neighbor about noise, smoke, trash, parking or pets, that keeps the peace and leaves a record.",
  href: "/#neighbor-rules-preview",
  audience: "owner",
  order: 230,
};
