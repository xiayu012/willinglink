import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const bindingOrder: ListedFeature = {
  id: "binding-order",
  title: POWERS["binding-order"].title,
  what: POWERS["binding-order"].blurb,
  href: "/#binding-order-preview",
  pickNote: "A later step, when the HOA keeps breaking the law after written requests.",
  audience: "owner",
  order: 360,
};
