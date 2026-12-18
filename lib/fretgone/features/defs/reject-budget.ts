import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const rejectBudget: ListedFeature = {
  id: "reject-budget",
  title: POWERS["reject-budget"].title,
  what: POWERS["reject-budget"].blurb,
  example: "Our board adopted a 2025 budget at the November 4 meeting that raises dues from $310 to $385 a month. In Connecticut owners can vote it down, and I want the steps and deadline to start a petition before the budget takes effect on January 1. I'm Samuel Okafor at 17 Birch Hollow Lane, Harbor Point Condominium Association.",
  href: "/#reject-budget-preview",
  pickNote: "When owners want to vote a budget down; to question an increase or a special assessment use assessment-increase.",
  audience: "owner",
  order: 340,
};
