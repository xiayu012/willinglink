import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const expenseDiscussion: ListedFeature = {
  id: "expense-discussion",
  title: "Discuss an HOA expense",
  what: "Ask the board to invite homeowners into the conversation about an expense.",
  href: "/#financial-discussion-preview",
  audience: "owner",
  order: 70,
};
