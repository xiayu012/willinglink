import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const reverseRule: ListedFeature = {
  id: "reverse-rule",
  title: POWERS["reverse-rule"].title,
  what: POWERS["reverse-rule"].blurb,
  href: "/#reverse-rule-preview",
  pickNote: "For owners who want to force a vote that undoes a rule; to ask how a rule was adopted, rules-vote comes first.",
  audience: "owner",
  order: 310,
};
