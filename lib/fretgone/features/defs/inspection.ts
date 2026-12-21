import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const inspection: ListedFeature = {
  id: "inspection",
  pickNote: "Only when something physical is damaged, leaking, broken or in disrepair and photos of it would be evidence; not for fees, bills, applications, approvals, records, votes or a fine already issued.",
  title: "Visual inspection",
  what: "Photograph anything in question, add the HOA rule, and see what the evidence supports.",
  example: "My name is Ray Nakamura, and I live at 8814 Fernhill Circle in Spokane, Washington, in the Fernhill Townhomes Association. On February 8 I found a water stain spreading across my ceiling near the shared wall with the unit next door. I took photos and want to check them against the association's maintenance rule to see whether the damage falls on the HOA.",
  href: "/inspection",
  audience: "owner",
  order: 80,
};
