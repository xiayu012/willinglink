import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const evCharger: ListedFeature = {
  id: "ev-charger",
  title: "Get an EV charger approved",
  what: "Ask your board to approve an EV charger with a letter that accepts every condition your state lets the HOA set.",
  example: "I want to install a Level 2 EV charger in my garage at 88 Larkspur Way in Boulder, Colorado, and I need the board's approval by June 30. The quote from ChargeRight is $1,850, and the work will be done by a licensed Colorado electrician. I'd like the approval to list the conditions the association is allowed to set under state law so there are no surprises later. My name is Marcus Oyelaran, 88 Larkspur Way, Larkspur Ridge Owners Association.",
  href: "/#ev-charger-preview",
  audience: "owner",
  order: 160,
};
