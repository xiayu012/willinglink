import { STEPS } from "@/workers/gmail/owner-survey-count.mjs";
import type { ListedFeature } from "../types";

/** 董事会向全体业主征求意见，页面 app/owner-survey（2026-12-23）。流程和规矩见 workers/gmail/owner-survey.mjs 开头。
 *  没写内行卡，只靠 pickNote；注释写成块注释，不自动收进网站 AI 的背景。
 *  steps 就是发起页上给人看的那几步，网站 AI 读的是同一份。 */
export const askOwners: ListedFeature = {
  id: "ask-owners",
  title: "Ask every owner what they prefer",
  what: "The board lists a few choices and what each costs a home. Every home picks one and can comment on its own page. We remind the ones who have not answered and count one answer per home. The board can give owners more time while it is open.",
  href: "/owner-survey",
  pickNote: "Only for a director or manager who wants to know what owners prefer before the board decides. It is a survey, not a binding vote: charging owners for a repair uses special-assessment-vote, and changing the governing documents uses amendment.",
  steps: STEPS,
  audience: "board",
  order: 410,
};
