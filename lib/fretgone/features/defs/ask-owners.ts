import { STEPS } from "@/workers/gmail/owner-survey-count.mjs";
import type { ListedFeature } from "../types";

/** 董事会或一位业主向全体业主征求意见，页面 app/owner-survey（2026-12-23）。流程和规矩见 workers/gmail/owner-survey.mjs 开头。
 *  没写内行卡，只靠 pickNote；注释写成块注释，不自动收进网站 AI 的背景。
 *  steps 就是发起页上给人看的那几步，网站 AI 读的是同一份。 */
export const askOwners: ListedFeature = {
  id: "ask-owners",
  title: "Ask every owner what they prefer",
  what: "The board, or any owner, lists a few choices and what each costs a home. A choice can have a picture. Every home picks one, or every choice it would accept if whoever asks allows that, and can comment on its own page. We remind the ones who have not answered and count one answer per home. Whoever asked can give owners more time while it is open, and an owner can bring directors onto the page to see the result.",
  href: "/owner-survey",
  pickNote: "For a director or manager who wants to know what owners prefer before the board decides, or an owner who wants neighbors to choose together between options and show the board the count, for example paying a special assessment at once or through an association loan, which color schemes homes would accept, or whether owners have seen what they need before a vote. Also when the board will not pay for something the whole building needs (master flood insurance, a repair) or a new rule would bind every home (screening buyers): put the price of each choice and what happens without it in front of every home. An owner does not need the list of owners: one link can be passed from neighbor to neighbor. It is a survey, not a binding vote: setting the monthly dues uses set-monthly-dues, a board charging owners for a repair uses special-assessment-vote, and a board changing the governing documents uses amendment-vote, and owners who want a change use amendment.",
  steps: STEPS,
  audience: "both",
  order: 410,
};
