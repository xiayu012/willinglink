import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const neighborLeak: ListedFeature = {
  id: "neighbor-leak",
  title: "Water from your neighbor's unit",
  what: "Water coming from the unit above or next door: a calm letter to the neighbor asking for their insurer and claim number, then a letter to the board. When a plumber already found the source, the neighbor chooses: fix it by a date, or allow the owner's plumber in writing. In most condominium states both letters name the law on letting neighbors or the association in for repairs.",
  example: "Water has been staining my bedroom ceiling near the north wall since Sunday, March 1, and it is now dripping onto my floor, so I think it's coming from the unit above, 3B. My neighbor Tom Reyes lives there, and I can let someone in to look any weekday after 5 p.m. The damage so far is about $3,000 in drywall and flooring, and I've already notified my own insurer, State Farm, and water is actively coming in right now. My name is Lena Ortiz, 402 Birchwood Terrace, Birchwood Condominium Association, in New Haven, Connecticut.",
  href: "/#neighbor-leak-preview",
  pickNote: "Also when the neighbor or their manager has gone silent, or the association says it is between two owners: the same page has the board letter, which asks about entry and about joists or shared walls.",
  audience: "owner",
  order: 190,
};
