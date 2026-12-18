import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import type { ListedFeature } from "../types";

// 六个“业主权力”功能之一（页面 app/owner-power-preview.tsx，内容在 owner-powers.mjs）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const holdMeeting: ListedFeature = {
  id: "hold-meeting",
  title: POWERS["hold-meeting"].title,
  what: POWERS["hold-meeting"].blurb,
  href: "/#hold-meeting-preview",
  pickNote: "For an annual or owners' meeting that is overdue by law; for board meetings held without notice use open-meetings, to call one by petition use petition.",
  audience: "owner",
  order: 320,
};
