/* 协会自己定的规则，要先登记或先发给业主才算数的州（2026-12-23，r/HOA 1au9l59 得州帖）。56 个辖区逐个读过，结论在 law-sweeps.mjs；这里只收读到原句的。
 * record：没登记（或存档）就没有效力、不能执行。sent：没先发给业主，业主就不受它约束，或不能据此罚款。
 * 只写了“应当通知”而没写后果的州（康涅狄格、华盛顿、弗吉尼亚、犹他等）不收：不能替法律下结论。
 * 佛州不收：§720.306(1)(e) 的“登记才生效”只管声明书、章程和细则，§720.301(8) 的定义里没有董事会定的规则。
 * 三封业主信（violation-response、fine-dispute、rules-vote）和董事页（board-violation-notice 的说明书）共用这一份。 */

/** @typedef {{ kind: 'record' | 'sent', cite: string, url: string, law: string, ask: (rule: string) => string, first: string }} RuleFiling */

const recorded = (/** @type {string} */ rule) => `the recording date and the book and page or instrument number of ${rule}`;

const TX = {
  kind: 'record', cite: 'Tex. Prop. Code §202.006', url: 'https://statutes.capitol.texas.gov/Docs/PR/htm/PR.202.htm',
  law: 'Under Tex. Prop. Code §202.006, a property owners\' association must file its dedicatory instruments in the real property records of the county, and a dedicatory instrument has no effect until it is filed. Under §202.001(1), that includes properly adopted rules and regulations of the association.',
  ask: recorded,
  first: 'In Texas a rule the board made has no effect until it is filed in the county\'s real property records (Tex. Prop. Code §202.006). If this one is not filed yet, file it first, then send the notice.',
};

const SC = {
  kind: 'record', cite: 'S.C. Code §27-30-130', url: 'https://www.scstatehouse.gov/code/t27c030.php',
  law: 'Under the South Carolina Homeowners Association Act, S.C. Code §27-30-130(A)(1), a homeowners association\'s governing documents must be recorded in the office of the clerk of court, register of mesne conveyance or register of deeds of the county where the property is located in order to be enforceable. Under §27-30-130(B)(2), rules, regulations and their amendments must be recorded in that office by January tenth of the year following their adoption or amendment in order to remain enforceable, and under §27-30-130(B)(1)(b) they must be made accessible to a member on request unless they are posted in a common area or available on the association\'s website.',
  ask: recorded,
  first: 'In South Carolina a rule the board made stays enforceable only if it is recorded with the county by January 10 of the year after it was adopted or changed (S.C. Code §27-30-130). If that date has passed and it is not recorded, record it first, then send the notice.',
};

const MD_HOA = {
  kind: 'record', cite: 'Md. Code, Real Prop. §11B-112(c)', url: 'https://mgaleg.maryland.gov/2026RS/Statute_Web/grp/11B-112.pdf',
  law: 'Under the Maryland Homeowners Association Act, Md. Code, Real Prop. §11B-112(c), rules a homeowners association adopts or amends must be deposited in the homeowners association depository kept by the clerk of the circuit court, and they are unenforceable until they are deposited.',
  ask: (/** @type {string} */ rule) => `the date ${rule} was deposited in the homeowners association depository`,
  first: 'In Maryland a homeowners association\'s rule is unenforceable until it is deposited in the homeowners association depository kept by the clerk of the circuit court (Real Prop. §11B-112(c)). If this one is not there yet, deposit it first, then send the notice.',
};

const MD_CONDO = {
  kind: 'sent', cite: 'Md. Code, Real Prop. §11-111(a)', url: 'https://www.hopb.co/maryland-condominium-act-title-11',
  law: 'Under the Maryland Condominium Act, Md. Code, Real Prop. §11-111(a), a condominium may adopt a rule only if each unit owner was first mailed or delivered a copy of the proposed rule, notice of the right to comment on it and its proposed effective date. This does not apply to rules adopted before July 1, 1984.',
  ask: (/** @type {string} */ rule) => `the date the proposed text of ${rule} was sent to unit owners, and how`,
  first: 'In Maryland a condominium may adopt a rule only if each unit owner was first sent the proposed rule, notice of the right to comment and its effective date (Real Prop. §11-111(a)). If that was not done, adopt the rule properly first, then send the notice.',
};

const GA = {
  kind: 'sent', cite: 'O.C.G.A. §44-3-223 and §44-3-76', url: 'https://www.hopb.co/georgia-property-owners-association-act-title-44-chapter-3-article-6',
  law: 'If this community is governed by the Georgia Property Owners\' Association Act or the Georgia Condominium Act, O.C.G.A. §44-3-223 and §44-3-76 require owners to comply with reasonable association rules that have been provided to the owners.',
  ask: (/** @type {string} */ rule) => `the date ${rule} was provided to the owners, and how`,
  first: 'Under Georgia\'s property owners\' association and condominium acts, owners must follow reasonable rules that have been provided to them (O.C.G.A. §44-3-223, §44-3-76). If owners were never given this one, send it to them first, then send the notice.',
};

const NV = {
  kind: 'sent', cite: 'NRS §116.31031(4)(a)', url: 'https://www.leg.state.nv.us/NRS/NRS-116.html',
  law: 'If this community is governed by NRS chapter 116, §116.31031(4)(a) does not allow a fine unless, at least 30 days before the violation, the person to be fined had been given written notice of the provisions of the governing documents it is based on.',
  ask: (/** @type {string} */ rule) => `the date I was given written notice of ${rule}, and how`,
  first: 'In Nevada the board may not fine unless the person had written notice of the rule at least 30 days before the violation (NRS §116.31031(4)(a)). If they did not, send them the rule first.',
};

const CA = {
  kind: 'sent', cite: 'Cal. Civ. Code §4350(d)', url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act',
  law: 'Under Cal. Civ. Code §4350(d), an operating rule the board makes is valid and enforceable only if it was adopted in good faith and in substantial compliance with that article. For the kinds of rules listed in §4355(a), §4360 calls for general notice of the proposed text at least 28 days before the board makes the rule, except in an emergency, and notice within 15 days after.',
  ask: (/** @type {string} */ rule) => `the dates of both notices to members for ${rule}, or say which exception applies`,
  first: 'In California a rule the board made is valid only if it was adopted in substantial compliance with the Civil Code (§4350(d)); for most rules on using a home or the common area, that means the proposed text went to members at least 28 days before and a notice within 15 days after (§4360). If that was not done, adopt the rule properly first, then send the notice.',
};

/** @type {Record<string, { hoa: RuleFiling, condo: RuleFiling }>} */
const STATES = /** @type {any} */ ({
  Texas: { hoa: TX, condo: TX },
  'South Carolina': { hoa: SC, condo: SC },
  Maryland: { hoa: MD_HOA, condo: MD_CONDO },
  Georgia: { hoa: GA, condo: GA },
  Nevada: { hoa: NV, condo: NV },
  California: { hoa: CA, condo: CA },
});
export const RULE_FILING_STATES = Object.keys(STATES);

/** 该州的规定；没读到就是 null，信和页面都不提。 */
export const ruleFiling = (/** @type {string} */ state, condo = false) => (Object.hasOwn(STATES, state) ? STATES[state][condo ? 'condo' : 'hoa'] : null);

/** 业主信里的一段：法条，加一句问日期和登记号。没有规定时是空数组。 */
export function ruleFilingLines(/** @type {string} */ state, condo = false, rule = 'the rule the notice relies on') {
  const f = ruleFiling(state, condo);
  return f ? ['', `${f.law} Please tell me ${f.ask(rule)}.`] : [];
}

/** 违规通知引的是不是董事会自己定的规则：写明出自声明书、章程或细则的不算；没写清的照样提醒。 */
export const boardMadeRule = (section = '') => /\b(rules?|regulations?|polic(y|ies)|resolutions?|guidelines?)\b/i.test(section) || !/\b(declaration|cc\s?&?\s?rs?|covenants?|by-?laws?|master deed|articles?|deed restrictions?)\b/i.test(section);
