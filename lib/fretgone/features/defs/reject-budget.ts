import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const rejectBudget: ListedFeature = {
  id: "reject-budget",
  title: POWERS["reject-budget"].title,
  what: POWERS["reject-budget"].blurb,
  href: "/#reject-budget-preview",
  pickNote: "When owners want to vote a budget down; to question an increase or a special assessment use assessment-increase.",
  audience: "owner",
  order: 340,
};
