import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const hoaAudit: ListedFeature = {
  id: "hoa-audit",
  title: POWERS["hoa-audit"].title,
  what: POWERS["hoa-audit"].blurb,
  example: "I think our treasurer has been moving reserve money without board approval, and about $42,000 looks unaccounted for since March 2024. I want to ask a court in Alabama to order an independent audit of the Magnolia Creek HOA books. I'm Tanya Brooks at 1205 Oak Terrace Road, Magnolia Creek Homeowners Association.",
  href: "/#hoa-audit-preview",
  pickNote: "Only when they suspect money is being misused and want an independent audit; to see the books first use records.",
  audience: "owner",
  order: 350,
};
