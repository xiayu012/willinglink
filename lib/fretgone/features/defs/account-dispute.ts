import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const accountDispute: ListedFeature = {
  id: "account-dispute",
  title: "Dispute an HOA bill",
  what: "Wrong charges, late fees, a repair charge, a payment plan, collection or court papers over dues.",
  href: "/#account-dispute-preview",
  audience: "owner",
  order: 60,
};
