import type { ListedFeature } from "../types";

/** 董事不开会签书面同意，页面 app/board-consent（2026-12-23）。标题、简介、什么时候推荐、首页按钮四处文字 jimmy 当天点头（“要。这个肯定要”），改动前先问他。
 *  编号和 workers/gmail/board-consent.mjs 不同名、注释写成块注释：那些开发注释没单独问过他，先不自动收进网站 AI 的背景。 */
export const decideWithoutMeeting: ListedFeature = {
  id: "decide-without-meeting",
  title: "Decide without a board meeting",
  what: "Each director signs agree or do not agree on their own page. What is not signed goes to an online board meeting.",
  href: "/board-consent",
  pickNote: "Only for a director or manager whose fellow directors do not answer. Not for owners' votes or elections.",
  audience: "board",
  order: 400,
};
