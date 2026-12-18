import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const courtRecords: ListedFeature = {
  id: "court-records",
  title: "Make your HOA hand over records",
  what: "Use your state's courts when the HOA ignores a records request.",
  href: "/#court-records-preview",
  pickNote: "Only when they want to see documents, numbers or proof.",
  audience: "owner",
  order: 40,
};
