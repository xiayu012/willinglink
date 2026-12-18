import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const hoaAudit: ListedFeature = {
  id: "hoa-audit",
  title: POWERS["hoa-audit"].title,
  what: POWERS["hoa-audit"].blurb,
  href: "/#hoa-audit-preview",
  pickNote: "Only when they suspect money is being misused and want an independent audit; to see the books first use records.",
  audience: "owner",
  order: 350,
};
