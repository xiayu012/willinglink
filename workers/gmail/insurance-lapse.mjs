/* 协会的总保险断过保、保不到、或只赔折旧价：法律要不要协会告诉每一户，要保到多少（2026-12-23，r/HOA 1hq3vh6）。
 * 起因：加州公寓，贷款公司要重置成本的总保单，协会只有折旧价的，买卖黄了；董事会说是山火后市场紧，保险经纪说是 6 到 11 月断过保。业主从没接到通知。
 * 谁说得对只有经纪书面写清楚才知道，所以信不替业主下结论：问断保日期、问通知，请经纪写明问过哪几家、差什么、最早哪天能换回重置成本。
 * 56 个辖区逐个读过，结论和原句在 law-sweeps/insurance-lapse-notice.mjs 和 insurance-replacement-cost.mjs；这里只收读到原句的。
 * change：保单有变更或终止就要通知每一户。gone：断了、没续上才要通知。short：买不到（或没有保）才要通知，折旧价保单不算，所以只问折旧价时不引。
 * 佛州两样都不收：718.111(11) 没有通知业主这一句；按重置成本投保那句 2026 年版已改成“可以”。 */

import { sayEntries } from './knowledge.mjs';

const CONDO = 'a condominium association';
const ANY = 'the association';

/** 标准法的写法：能买到就必须保，买不到就必须马上通知每一户。两头总有一头。 */
const short = (/** @type {string} */ cite, who = ANY, whom = 'all unit owners', when = 'promptly') => ({
  kind: 'short', cite,
  law: `Under ${cite}, ${who} must maintain property insurance on the common elements to the extent it is reasonably available, and if it is not reasonably available the association must ${when} give ${whom} notice of that fact. So for any time without it, either the coverage could be bought or every owner was due a notice.`,
});
/** 1980 年版标准法：只要没有保，就要通知。 */
const unmaintained = (/** @type {string} */ cite, who = CONDO, when = 'promptly') => ({
  kind: 'short', cite,
  law: `Under ${cite}, ${who} must maintain property insurance to the extent it is reasonably available, and if that insurance is not maintained the association must ${when} give all unit owners notice of that fact.`,
});
const changed = (/** @type {string} */ cite, whom = 'each unit owner') => ({
  kind: 'change', cite,
  law: `Under ${cite}, written notice of an insurance policy obtained for a condominium association, and of any later change in it or termination of it, must be promptly furnished to ${whom}.`,
});

/** @type {Record<string, { kind: string, cite: string, law: string }>} */
export const COVER_NOTICE = {
  Alabama: short('Ala. Code §35-8A-313(c)', CONDO),
  Alaska: short('Alaska Stat. §34.08.440(c)', ANY, 'each unit owner'),
  Arizona: short('A.R.S. §33-1253(C)', CONDO),
  California: {
    kind: 'change', cite: 'Cal. Civ. Code §5810',
    law: 'Under California Civil Code §5810, the association must, as soon as reasonably practicable, give individual notice to all members if a policy described in the annual budget report has lapsed or been canceled and is not immediately renewed, restored or replaced, or if there is a significant change in it, such as a reduction in coverage or limits. If the association receives a notice of nonrenewal, it must immediately notify its members if replacement coverage will not be in effect by the date the existing coverage will lapse.',
  },
  Colorado: {
    kind: 'gone', cite: 'C.R.S. §38-33.3-313(3)',
    law: 'Under C.R.S. §38-33.3-313(3), if the insurance the association must carry is not reasonably available, or if a policy is canceled or not renewed without a replacement policy having been obtained, the association must promptly give all unit owners notice of that fact.',
  },
  Connecticut: short('Conn. Gen. Stat. §47-255(c)'),
  Delaware: short('25 Del. C. §81-313(c)'),
  'District of Columbia': changed('D.C. Code §42-1904.01(a)'),
  Indiana: changed('Ind. Code §32-25-8-9(d)', 'each co-owner whose interest may be affected'),
  Kentucky: short('KRS §381.9187(2)', CONDO, 'all unit owners', 'immediately'),
  Louisiana: unmaintained('La. R.S. §9:1123.112(B)'),
  Maine: short('33 M.R.S. §1603-113(c)', CONDO),
  Maryland: { kind: 'gone', cite: 'Md. Code, Real Prop. §11-114(b)(1)(i)', law: 'Under Md. Code, Real Prop. §11-114(b)(1)(i), a condominium\'s council of unit owners must give notice to all unit owners of the termination of any insurance policy within 10 days of termination.' },
  Minnesota: short('Minn. Stat. §515B.3-113(c)'),
  Missouri: short('Mo. Rev. Stat. §448.3-113(3)', CONDO),
  Nebraska: short('Neb. Rev. Stat. §76-871(c)', CONDO),
  Nevada: short('NRS §116.3113(4)', ANY, "all units' owners"),
  'New Hampshire': changed('RSA §356-B:43, II'),
  'New Mexico': short('NMSA §47-7C-13(C)', CONDO),
  'New York': { kind: 'change', cite: 'Real Property Law §339-bb', law: 'Under New York Real Property Law §339-bb, a condominium\'s board of managers must give written notice of the building\'s insurance, and of any change in it or termination of it, to each unit owner.' },
  'North Carolina': short('N.C. Gen. Stat. §47C-3-113(c) (condominiums) and §47F-3-113(b) (planned communities)', ANY, 'all owners'),
  Pennsylvania: unmaintained('68 Pa.C.S. §3312(b) (condominiums) and §5312(c) (planned communities)', ANY),
  'Rhode Island': short('R.I. Gen. Laws §34-36.1-3.13(c)', CONDO),
  Tennessee: short('Tenn. Code §66-27-413(c)', CONDO),
  Texas: short('Tex. Prop. Code §82.111(c)', CONDO, 'all unit owners and lienholders', 'then'),
  Utah: {
    kind: 'short', cite: 'Utah Code §57-8-43(4) and §57-8a-403',
    law: 'Under Utah Code §57-8-43(4) (condominiums) and §57-8a-403 (community associations), an association that becomes aware that the property insurance it must maintain is not reasonably available must give all owners notice of that within seven calendar days. So for any time without it, either the coverage could be bought or every owner was due a notice.',
  },
  Vermont: short('27A V.S.A. §3-113(c)'),
  Virginia: changed('Va. Code §55.1-1963(C)'),
  Washington: {
    kind: 'change', cite: 'RCW §64.34.352(2) and §64.90.470(3)',
    law: 'Under RCW §64.34.352(2), if the property insurance a condominium association must maintain is not reasonably available, or is modified, canceled or not renewed, the association must promptly give each unit owner notice of that fact. For newer communities, RCW §64.90.470(3) requires prompt notice to all unit owners when the required insurance is not reasonably available.',
  },
  'West Virginia': short('W. Va. Code §36B-3-113(c)'),
  'Northern Mariana Islands': unmaintained('Public Law 3-86, §3-112(b)'),
};

/** 要保到重置成本的多少。只收现行条文写明是“重置成本”的；写“折旧价的八成”的州，折旧价保单本来就合格，不能拿来说协会错了。 */
/** @type {Record<string, { cite: string, law: string }>} */
export const COVER_AMOUNT = {
  Colorado: { cite: 'C.R.S. §38-33.3-313(1)(a)', law: 'Under C.R.S. §38-33.3-313(1)(a), the association\'s property insurance, to the extent reasonably available, must be not less than the full insurable replacement cost of the insured property, less applicable deductibles, when it is bought and at each renewal.' },
  'District of Columbia': { cite: 'D.C. Code §42-1904.01(b)', law: 'Under D.C. Code §42-1904.01(b), unless the condominium instruments expressly provide otherwise, a condominium association\'s property insurance, to the extent reasonably available, must be not less than 90% of the replacement cost of the insured property when it is bought and at each renewal.' },
  Georgia: { cite: 'O.C.G.A. §44-3-107(a)(1)', law: 'Under O.C.G.A. §44-3-107(a)(1), a condominium association must obtain property insurance in an amount consonant with the full insurable replacement cost, less deductibles, of all buildings and structures in the condominium.' },
  Hawaii: { cite: 'HRS §514B-143(a)', law: 'Under HRS §514B-143(a), unless the declaration or bylaws provide otherwise, a condominium association must at all times maintain property insurance of not less than the full insurable replacement cost of the insured property, less deductibles.' },
  Illinois: { cite: '765 ILCS 605/12(a)(1)', law: 'Under 765 ILCS 605/12(a)(1), a policy may not be issued to a condominium association or renewed unless its property insurance is not less than the full insurable replacement cost of the insured property, less deductibles.' },
  Minnesota: { cite: 'Minn. Stat. §515B.3-113(a)', law: 'Under Minn. Stat. §515B.3-113(a), the association\'s property insurance, to the extent reasonably available, must be not less than the full insurable replacement cost of the insured property, less deductibles, when it is bought and at each renewal.' },
  'New Hampshire': { cite: 'RSA §356-B:43, I(a)', law: 'Under RSA §356-B:43, I(a), the condominium instruments must require a master casualty policy in an amount equal to the full replacement value of the structures.' },
  'North Carolina': { cite: 'N.C. Gen. Stat. §47C-3-113(a)', law: 'Under N.C. Gen. Stat. §47C-3-113(a), a condominium association\'s property insurance, to the extent available, must be not less than 80% of the replacement cost of the insured property when it is bought and at each renewal.' },
  Ohio: { cite: 'Ohio Rev. Code §5311.16(B)', law: 'Under Ohio Rev. Code §5311.16(B), unless the declaration or bylaws provide otherwise, a condominium\'s board must maintain fire and extended coverage insurance on all buildings in an amount not less than 90% of the replacement cost.' },
  Oregon: { cite: 'ORS §94.675(1)(a)', law: 'Under ORS §94.675(1)(a), a homeowners association\'s insurance on the common property must cover the full replacement cost of repair or reconstruction, if that insurance is available at reasonable cost.' },
  Tennessee: { cite: 'Tenn. Code §66-27-413(a)(1)', law: 'Under Tenn. Code §66-27-413(a)(1), a condominium association\'s property insurance, to the extent reasonably available, must be no less than 80% of the total replacement cost of the insured property when it is bought and at each renewal.' },
  Utah: { cite: 'Utah Code §57-8-43 and §57-8a-405', law: 'Under Utah Code §57-8-43 (condominiums) and §57-8a-405 (community associations), the association\'s property insurance, to the extent reasonably available, may not be less than 100% of the full replacement cost of the insured property when it is bought and at each renewal.' },
  Wisconsin: { cite: 'Wis. Stat. §703.17(1)', law: 'Under Wis. Stat. §703.17(1), a condominium association must obtain insurance for the property for not less than its full replacement value.' },
};

/** 知识条目：保险怎么了（cover：gone 断过或快断，reduced 只赔折旧价、贷款公司不收）→ 引哪一句。
 * @type {import('./knowledge.mjs').Entry[]} */
export const COVER_ENTRIES = [
  ...Object.entries(COVER_NOTICE).map(([state, x]) => ({
    slot: 'law', when: { state: [state], cover: x.kind === 'change' ? ['gone', 'reduced'] : ['gone'] }, say: x.law, law: { cite: x.cite, sweep: 'insurance-lapse-notice' },
  })),
  ...Object.entries(COVER_AMOUNT).map(([state, x]) => ({
    slot: 'law', when: { state: [state], cover: ['reduced'] }, say: `${x.law} Please tell me how a policy that pays only actual cash value meets that.`, law: { cite: x.cite, sweep: 'insurance-replacement-cost' },
  })),
];

/**
 * 信里引的法律。gone：断过保或快断；reduced：现在的保单只赔折旧价、贷款公司不收。
 * @param {string} state @param {{ gone?: boolean, reduced?: boolean }} what
 */
export const coverLaw = (state, { gone = false, reduced = false }) =>
  sayEntries(COVER_ENTRIES, 'law', { state, cover: [...(gone ? ['gone'] : []), ...(reduced ? ['reduced'] : [])] });

const GAP_ASK = 'Every date in the last 24 months when the association\'s property or liability insurance was not in force or was reduced, the reason, and any loss that happened on those dates. If there was none, please say so.';
const NOTICE_ASK = 'If there was a gap or a reduction: a copy of the notice sent to owners about it and the date it went out. If none was sent, please send one to every owner now, with those dates and what the policy covers today.';
const AGENT = 'a written statement from the association\'s insurance agent: which insurers were asked for replacement cost coverage, which declined and why, what each one needs before it will offer it, and the earliest date it could start.';
const AGENDA = 'the date of the board meeting where the application for that coverage will be taken up. Please put it on the agenda.';
const cap = (/** @type {string} */ x) => x[0].toUpperCase() + x.slice(1);
/**
 * 要什么。断过保：哪些天、通知过没有；只赔折旧价：经纪写明怎么换回重置成本。只知道断过保、不知道现在补齐没有时，后两条加“如果还没补齐”。
 * @param {{ gone?: boolean, reduced?: boolean, agenda?: boolean }} what
 */
export function coverAsks({ gone = false, reduced = false, agenda = true }) {
  if (!gone && !reduced) return [];
  const path = [AGENT, ...(agenda ? [AGENDA] : [])];
  return [GAP_ASK, NOTICE_ASK, ...path.map((x) => (reduced ? cap(x) : `If full replacement cost coverage is not in place today: ${x}`))];
}
