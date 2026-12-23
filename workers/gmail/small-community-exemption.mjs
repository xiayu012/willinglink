// 协会说自己“不受州业主协会法管”时怎么办（读帖 2026-12-23，科罗拉多 16zcs2y：455 户、会费一年不到 300 美元，协会说自己豁免，108 户被交给律师追债）。
// 这种豁免确有其事，不能告诉业主“没有这回事”。但在多数有它的州，看的是登记的声明书里有没有写死会费上限，不是会费碰巧低；另一些州看户数或全年预算。
// 所以信里不断言对方错，只请它拿出写着上限的那一页或那几个数字。拿得出，州法那几句就不管它，改按声明书、章程和协会自己的催缴规定来；拿不出，就照州法办。
// 只写读过原文的州（56 个辖区的结论在 law-sweeps/small-community-exemption.mjs）。这些豁免管的是独栋、联排的规划小区，公寓一律用通用问法。
// 华盛顿州（RCW 64.90）也有低会费例外，但留下来仍然适用的条文很多，查账、开会、留置权都在内，所以那里用通用问法，不写它会免掉什么。

// limit：声明书里写死会费上限；size：看户数或钱数。
const RULES = {
  Colorado: { law: 'the Colorado Common Interest Ownership Act', cite: 'C.R.S. §38-33.3-116 and §38-33.3-119', limit: true },
  Alaska: { law: 'the Alaska Uniform Common Interest Ownership Act', cite: 'AS §34.08.030', limit: true },
  Connecticut: { law: 'the Connecticut Common Interest Ownership Act', cite: 'Conn. Gen. Stat. §47-215', limit: true },
  Vermont: { law: 'the Vermont Common Interest Ownership Act', cite: '27A V.S.A. §1-203', limit: true },
  'West Virginia': { law: 'the West Virginia Uniform Common Interest Ownership Act', cite: 'W. Va. Code §36B-1-203', limit: true },
  // 特拉华 2009 年以前建的小区，看的是实际平均会费（不超过 500 美元，每年可上调），所以那里会费低本身就可能算数。
  Delaware: { law: 'the Delaware Uniform Common Interest Ownership Act', cite: '25 Del. C. §81-118 and §81-120', size: 'the date the community was created, the number of units, and the average yearly assessment or the limit in the declaration' },
  // 内华达：超过 6 户的住宅小区，业主会议、查账、罚款那些条文仍然管（第 3 款）。
  Nevada: { law: 'NRS Chapter 116', cite: 'NRS 116.1203', size: 'the number of units. Please note that under subsection 3 much of the chapter still applies to a residential community of more than 6 units' },
  'North Carolina': { law: 'the North Carolina Planned Community Act', cite: 'N.C. Gen. Stat. §47F-1-102', size: 'the number of lots and the date the community was created' },
  Illinois: { law: 'the Illinois Common Interest Community Association Act', cite: '765 ILCS 160/1-75', size: 'the number of units, the total yearly budgeted assessments, and whether the association is incorporated under the General Not For Profit Corporation Act' },
  Oregon: { law: 'the Oregon Planned Community Act', cite: 'ORS 94.550 and 94.570', size: 'the date the community was created, the number of lots, and the estimated yearly assessment for all lots' },
  Kansas: { law: 'the Kansas Uniform Common Interest Owners Bill of Rights Act', cite: 'K.S.A. 58-4605 and 58-4606', size: 'the number of units' },
  Minnesota: { law: 'the Minnesota Common Interest Ownership Act', cite: 'Minn. Stat. §515B.1-102', size: 'the number of units and the date the community was created' },
};
export const EXEMPTION_STATES = Object.keys(RULES);

const SAID = /\bexempt(?:ed|ion)?\b[^.]{0,80}\b(?:act|laws?|statutes?|code|ccioa|ucioa)\b|\b(?:act|laws?|statutes?|ccioa|ucioa)\b[^.]{0,40}\b(?:does not|doesn['’]t|do not|don['’]t) apply to (?:us|them|the (?:hoa|association|community))\b|\b(?:hoa|association|community|we|they)\b[^.]{0,30}\bnot (?:subject to|covered by|governed by) (?:the )?[^.]{0,30}\b(?:act|state law|ccioa|ucioa)\b/i;
/** 勾了那一栏，或经过里说了协会自称不受州法管。 */
export const claimsExempt = (ticked, text = '') => ticked === true || SAID.test(String(text));

/** 信里的那一条：请协会拿出豁免的依据。 */
export function exemptionAsk(state, kind = 'hoa', forRecords = false) {
  const r = kind === 'condo' ? null : RULES[state];
  const either = `If you cannot, please follow the state law. If you can, ${forRecords ? 'please treat this as a request under the bylaws and the law the association is incorporated under' : "show me the provision of the declaration, the bylaws or the association's own written policy that you relied on for each step you have taken"}.`;
  if (r?.limit) return `You have said the association is exempt from ${r.law}. Low dues alone do not decide that: the exemption for low dues depends on a yearly limit written in the declaration (${r.cite}). Send me the recorded page that sets that limit, with its recording date and number, and the limit as adjusted for this year. If you rely on the number of units instead, tell me the number and the date the community was created. ${either}`;
  if (r) return `You have said the association is exempt from ${r.law}. Send me the facts that decide it under ${r.cite}: ${r.size}. ${either}`;
  return `You have said the association is exempt from the state's ${kind === 'condo' ? 'condominium' : 'homeowners association'} law. Tell me the section of the law that exempts it, and send me the recorded page or the figures that meet that section. ${either}`;
}
