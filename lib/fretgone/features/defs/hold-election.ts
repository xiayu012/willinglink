import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const holdElection: ListedFeature = {
  id: "hold-election",
  title: POWERS["hold-election"].title,
  what: POWERS["hold-election"].blurb,
  example: "I'm a homeowner in Colorado, and our board seats haven't been put to a vote in over three years, even though the terms expired last March. I want to know how to force an election before the next meeting on June 12. I'm Dana Whitfield at 88 Larkspur Court, Pinecrest HOA.",
  href: "/#hold-election-preview",
  pickNote: "When an election was held and broke the rules, or they want only the state law. When terms have run out with no election, or only some seats are offered, use board-election (overdue). For doubts about how an election was run use board-election.",
  audience: "owner",
  order: 330,
};
