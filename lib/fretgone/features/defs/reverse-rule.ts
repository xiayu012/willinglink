import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const reverseRule: ListedFeature = {
  id: "reverse-rule",
  title: POWERS["reverse-rule"].title,
  what: POWERS["reverse-rule"].blurb,
  example: "On April 10, the board at Kingsport Estates in Little Rock, Arkansas, passed a rule banning all flags except the U.S. flag, and most owners I've spoken with want it undone. I'd like to force a vote to reverse it, and I'm willing to collect signatures from other owners to do it. The rule was adopted without a member vote, which I believe matters here. My name is Terrence Bell, 66 Kingsport Circle, Kingsport Estates Homeowners Association.",
  href: "/#reverse-rule-preview",
  pickNote: "For owners who want to force a vote that undoes a rule; to ask how a rule was adopted, rules-vote comes first.",
  audience: "owner",
  order: 310,
};
