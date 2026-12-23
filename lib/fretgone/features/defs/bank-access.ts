import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const bankAccess: ListedFeature = {
  id: "bank-access",
  title: "Get bank access back",
  what: "Our AI secretary runs a short online board meeting and prepares the bank papers.",
  example: "Our HOA's operating account at Coastal Credit Union in Wilmington, Delaware was frozen on March 15 after the treasurer resigned, and the association has $12,400 locked in it. With no authorized signers, we can't pay the landscaper or the $3,800 insurance premium due April 1. I need a board meeting set up quickly to appoint new signers. My name is Angela Brooks, 17 Harbor View Circle, Harbor View Townhome Association.",
  href: "/#bank-access-preview",
  pickNote: "For a board member when the association's bank account is frozen or has no authorized signers, or when only the management company controls it, and a board meeting is needed to name who signs and who can view. The bank already refused the board or sent it to the manager: add board-manager as well.",
  audience: "board",
  order: 170,
};
