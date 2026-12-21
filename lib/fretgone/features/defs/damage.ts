import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const damage: ListedFeature = {
  id: "damage",
  pickNote: "Only when they say something of theirs was damaged or they lost money and want to be paid for it; a leak, a noise or a rule dispute with no stated loss is not enough.",
  title: "Settle a damage claim",
  what: "Work toward an agreement on damage and repair costs.",
  example: "I'm Lena Brooks at 347 Orchard Park Drive in Naperville, Illinois, in the Orchard Park HOA. On January 20 a large limb from the common-area oak fell and crushed the roof of my detached garage, and the repair estimate is $6,200. I'd like to work out an agreement with the association on who pays for the damage and the repairs.",
  href: "/settlement",
  audience: "owner",
  order: 90,
};
