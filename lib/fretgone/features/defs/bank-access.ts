import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const bankAccess: ListedFeature = {
  id: "bank-access",
  title: "Get bank access back",
  what: "Our AI secretary runs a short online board meeting and prepares the bank papers.",
  href: "/#bank-access-preview",
  audience: "owner",
  order: 170,
};
