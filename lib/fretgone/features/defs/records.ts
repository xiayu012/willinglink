import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const records: ListedFeature = {
  id: "records",
  title: "Get HOA financial records",
  what: "Ask your HOA for its financial records.",
  example: "I'm Priya Raman at 96 Willow Creek Drive in Plano, Texas, and I'm an owner in Willow Creek Estates HOA. On June 10 I asked the association for its 2023 budget, bank statements, and current reserve study, and I want to see the actual numbers behind the $310 monthly dues increase. Please send copies of those financial records to my address.",
  href: "/#records-preview",
  pickNote: "Only when they want to see documents, numbers or proof.",
  audience: "owner",
  order: 30,
};
