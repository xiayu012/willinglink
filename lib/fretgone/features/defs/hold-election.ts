import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const holdElection: ListedFeature = {
  id: "hold-election",
  title: POWERS["hold-election"].title,
  what: POWERS["hold-election"].blurb,
  href: "/#hold-election-preview",
  pickNote: "When seats have not been put to a vote; for doubts about how an election was run use board-election.",
  audience: "owner",
  order: 330,
};
