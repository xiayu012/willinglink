import type { ListedFeature } from "../types";

// 对董事会以外的人的一封信（2026-12-24），信在 workers/gmail/third-party.mjs：只告知和请求，不引法条、不提牌子。
export const thirdPartyNote: ListedFeature = {
  id: "third-party-note",
  title: "Write to someone else it involves",
  what: "A short letter to your landlord, your lender, the title or closing company or your insurance agent: who you are to them, what happened and the one thing you ask.",
  pickNote: "When someone outside the association needs to hear about it or has something they need: a landlord, a mortgage lender, a title or closing company, an insurance agent.",
  example: "I rent my condo and the HOA is fining me for the balcony. I need to tell my landlord.",
  href: "/third-party",
  audience: "owner",
  order: 82,
};
