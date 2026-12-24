// 联邦法条的原句记录（全国一条，放不进按 56 个辖区排的 law-sweeps）。格式和那边一样：{ has, quote, url }。
// 2026-12-24 读原文：govinfo.gov 与 law.cornell.edu 两处一致。回话里的“一年内向 HUD 投诉”只在这一轮读功能时带出这条才放行（cited.ts）。
export const FHA_COMPLAINT = {
  has: "42 U.S.C. §3610(a)(1)(A)(i)",
  quote: "An aggrieved person may, not later than one year after an alleged discriminatory housing practice has occurred or terminated, file a complaint with the Secretary alleging such discriminatory housing practice.",
  url: "https://www.law.cornell.edu/uscode/text/42/3610",
};

/** 会碰到公平住房的功能：残疾通融、出租限制、种族等偏见、执法不一。 */
export const FAIR_HOUSING_FEATURES = new Set(["change-request", "rental-request", "angry-owner", "equal-enforcement"]);
