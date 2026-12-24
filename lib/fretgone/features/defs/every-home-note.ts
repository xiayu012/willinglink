import type { ListedFeature } from "../types";

// 发给每一户的署名短说明（2026-12-24），信在 workers/gmail/every-home.mjs：只写本人填的事实，不引法条，留一句可更正。
export const everyHomeNote: ListedFeature = {
  id: "every-home-note",
  title: "Send every home the same short note",
  what: "One signed note to all neighbors: your side of something said about you, the facts on a matter that affects everyone, where things stand, or a heads-up to homes that may have been charged too.",
  pickNote: "When the whole neighborhood has heard one side or needs the same facts: an anonymous letter or posts sent around, talk that the board broke the rules before an election, a board that must tell owners where messy accounts stand, or neighbors who may have been fined the same way. A note to one neighbor is neighbor-letter; asking every home to choose is ask-owners; a joint letter to the board is petition or group-action.",
  example: "Someone slipped an unsigned letter about my early truck warm-up into every mailbox. I want every neighbor to hear what I changed.",
  href: "/every-home",
  audience: "both",
  order: 83,
};
