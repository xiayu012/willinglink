import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const bindingOrder: ListedFeature = {
  id: "binding-order",
  title: POWERS["binding-order"].title,
  what: POWERS["binding-order"].blurb,
  example: "The Saguaro Vista HOA in Arizona has refused to release my pool access records and keeps charging a $75 late fee, even after I sent written requests on July 8, July 29 and September 3. I want to know whether a state agency can order them to follow the law, not just a court. I'm Jorge Delgado at 3320 Palo Verde Drive, Saguaro Vista HOA.",
  href: "/#binding-order-preview",
  pickNote: "A later step, when the HOA keeps breaking the law after written requests.",
  audience: "owner",
  order: 360,
};
