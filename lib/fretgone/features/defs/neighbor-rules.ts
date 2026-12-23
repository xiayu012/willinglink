import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const neighborRules: ListedFeature = {
  id: "neighbor-rules",
  title: "A neighbor is breaking the rules",
  what: "Noise, smoke, work at the wrong hours, renters, trash, something harmful put in a shared area, rats and insects coming from next door, people cutting through your yard, using or blocking your driveway, or a resident who frightens or threatens people: a calm note to the neighbor, then a letter asking the board to enforce the rule.",
  example: "I live in a condo at 12 Willow Bend in Phoenix, Arizona, and my neighbor in unit 7B has been smoking on their balcony almost every evening from about 6 to 9 p.m. since February 10, and the smoke drifts into my unit through the sliding door. The community bylaws ban smoking on balconies, and I've already spoken to them once with no change. My name is Ray Fontaine, 12 Willow Bend, Willow Bend Condominium Association.",
  href: "/#neighbor-rules-preview",
  audience: "owner",
  order: 200,
};
