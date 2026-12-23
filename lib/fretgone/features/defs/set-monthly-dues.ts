import { DUES_STEPS } from "@/workers/gmail/owner-survey-count.mjs";
import type { ListedFeature } from "../types";

/** 业主一起定每月会费，页面 app/set-dues（2026-12-23，r/fuckHOA 6m1qph）。在“征询全体业主”上加一种：选金额，再接本州法定的那一步。
 *  流程和规矩见 workers/gmail/owner-survey.mjs 开头第 7 条，州规则在 dues-rules.mjs。
 *  没写内行卡，只靠 pickNote；注释写成块注释，不自动收进网站 AI 的背景。 */
export const setMonthlyDues: ListedFeature = {
  id: "set-monthly-dues",
  title: "Set the monthly dues together with your neighbors",
  what: "Offer two or three monthly amounts and say what each one fixes and leaves undone. Every home picks one on its own page. The amount with the most support then goes through the step the state requires, and once adopted it applies to every home. Any owner or director can start.",
  href: "/set-dues",
  pickNote: "For an owner or director whose community argues about dues: too low to keep the place up, neighbors who refuse any increase, or a board that cannot get support to raise them. The count by itself does not change dues; the board still completes the state step. Not for an owner who only objects to an increase already made (assessment-increase, reject-budget), or for a one-time repair charge (special-assessment-vote).",
  steps: DUES_STEPS,
  audience: "both",
  order: 411,
};
