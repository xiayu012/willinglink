import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const holdMeeting: ListedFeature = {
  id: "hold-meeting",
  title: POWERS["hold-meeting"].title,
  what: POWERS["hold-meeting"].blurb,
  example: "Our HOA in Little Rock, Arkansas, has not held an annual owners' meeting since March 2023, and the bylaws and state law both require one. I'd like the board to schedule it within the next 60 days, and I'm prepared to ask a court to order it if they don't. Several owners have asked me to raise this with the board. My name is Yvonne Castellano, 9 Riverbend Lane, Riverbend Estates Owners Association.",
  href: "/#hold-meeting-preview",
  pickNote: "For an annual or owners' meeting that is overdue by law; for board meetings held without notice use open-meetings, to call one by petition use petition.",
  audience: "owner",
  order: 320,
};
