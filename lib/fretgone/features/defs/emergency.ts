import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const emergency: ListedFeature = {
  id: "emergency",
  title: "Emergency repairs without a manager",
  what: "Propose a plan to your board; once directors approve, our AI calls the approved vendor when an owner reports.",
  href: "/#emergency-plan-preview",
  audience: "owner",
  order: 150,
};
