import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const amendment: ListedFeature = {
  id: "amendment",
  title: "Change your HOA’s rules",
  what: "Invite your neighbors to change your governing documents together.",
  example: "My name is Sam Whitaker, and I live at 415 Juniper Ridge Way in Bend, Oregon, in the Juniper Ridge HOA. Our covenants currently ban all outdoor clotheslines, and several neighbors want that rule changed. I'd like to invite my neighbors to work together on amending our governing documents so the rule can be updated.",
  pickNote: "For owners who ask the board to change the documents. A board or manager that wants to put its own change to the owners uses amendment-vote.",
  href: "/amendment",
  audience: "owner",
  order: 120,
};
