// 每月会费（年度预算）各州谁定、业主能不能否决或要不要表决、涨多少要过一道（2026-12-23）。
// 起因：r/fuckHOA 6m1qph，老住户怕涨会费，小区一年年烂下去，想修的人当董事也推不动。
// jimmy 11:57：“让业主们一起制定每个月的会费，这样就变成了一个群体的规矩”，之后不交的走正常催缴。所以业主选出来的数要走完本州法定的那一步，才算规矩。
// 和 special-assessment-rules.mjs 同一套走法（approve / reject / board），由那边的 assessmentPlan 挑用；这里只管常规会费。
// 只收读到条文原文的州，56 个辖区的来源在 law-sweeps.mjs“每月会费”那一条；没读到的按他们自己的文件走，页面照实说。
// up = 比现在涨百分之几；不知道现在多少就当涨得很多，宁可多走一步。

/** @typedef {import('./special-assessment-rules.mjs').StateRule & { after?: string }} DuesRule */
/** @typedef {{ kind: 'condo' | 'hoa', up: number, homes: number, docs: boolean }} DuesCase */

const TWO_THIRDS = 200 / 3;
const LAST = 'If they do, the last approved budget and its dues continue';
/** @returns {DuesRule} */
const veto = (law, min, max, extra = {}) => ({ mode: 'reject', pct: 50, base: 'all', min, max, law, says: `the budget that sets the dues goes to a meeting of the owners, and it stands unless more than half of all owners reject it. ${LAST}`, ...extra });
/** @returns {DuesRule} */
const board = (law, min, says, extra = {}) => ({ mode: 'board', min, law, says, ...extra });

const UTAH = (law) => board(law, 14, 'the board adopts the budget and presents it at a meeting of the owners', { after: `Owners can still undo it: at least 51 percent of all voting interests can disapprove the budget at a special meeting that owners call within 45 days after this meeting (${law}).` });

/** @type {Record<string, { rule: (x: DuesCase) => DuesRule | null, due?: { min?: number, max?: number, law: string, condo?: boolean, hoa?: boolean }, summary?: string }>} */
export const DUES = {
  Alabama: { rule: (x) => x.kind === 'condo' ? veto('Ala. Code § 35-8A-303(c)', 10, 50, { base: 'voting', says: `the budget that sets the dues goes to a meeting of the owners, and it stands unless more than half of the owners present in person or by proxy reject it. ${LAST}` }) : null },
  Alaska: { rule: () => veto('AS 34.08.330(c)', 14, 30) },
  Arizona: { rule: (x) => x.kind === 'condo' ? veto('A.R.S. § 33-1243(D)', 14, 30)
    : x.up > 20 ? { mode: 'approve', pct: 50, base: 'all', min: 10, law: 'A.R.S. § 33-1803(A)', says: 'dues more than 20 percent above last year need the approval of a majority of all members, and a lower limit in the documents still applies' }
      : board('A.R.S. § 33-1803(A)', 14, 'the board may raise dues by up to 20 percent a year without a member vote, unless the documents set a lower limit') },
  California: {
    rule: (x) => x.up > 20
      ? { mode: 'approve', pct: 50, base: 'voting', quorumPct: 50, min: 30, law: 'Civil Code § 5605(b)', overrides: true, secret: true, says: 'dues more than 20 percent above last year need a majority of the votes, with more than half of all members voting' }
      : { ...board('Civil Code § 5605(b)', 4, 'the board may raise dues by up to 20 percent a year without a member vote, once the annual budget report has gone out'), overrides: true },
    due: { min: 30, max: 60, law: 'Civil Code § 5615' },
  },
  Colorado: { rule: () => veto('C.R.S. § 38-33.3-303(4)', undefined, undefined) },
  Connecticut: { rule: () => veto('Conn. Gen. Stat. § 47-261e(a)', 10, 60) },
  Delaware: { rule: () => veto('25 Del. C. § 81-324(a)', 14, 60) },
  Florida: { rule: (x) => x.kind === 'condo'
    ? board('Fla. Stat. § 718.112(2)(e)', 14, 'owners get at least 14 days’ notice of the budget meeting, with a copy of the proposed budget, handed over, mailed or sent electronically', x.up > 15 ? { after: 'Dues this far above last year may require the board to offer a substitute budget without discretionary spending at the same meeting. The substitute is adopted if a majority of all voting interests approve it (Fla. Stat. § 718.112(2)(e)).' } : {})
    : board('Fla. Stat. § 720.303(2)(c)2', 14, 'owners get written notice at least 14 days before the board meeting, saying that assessments will be considered, and it is also posted on the property') },
  Hawaii: { rule: () => null, due: { min: 30, law: 'HRS § 514B-144(h) and § 421J-9' } },
  Idaho: { rule: (x) => x.kind === 'hoa' && !x.docs ? { mode: 'approve', pct: 50, base: 'all', min: 10, law: 'Idaho Code § 55-3204(3)(d)', says: 'when the governing documents do not say how assessments are set, they need a majority of the members' } : null },
  Illinois: {
    rule: (x) => x.kind === 'condo'
      ? board('765 ILCS 605/18(a)', 25, 'owners get a copy of the proposed yearly budget at least 25 days before the board adopts it, showing what goes to reserves, repairs and taxes', x.up > 15 ? { petition: { pct: 20, days: 21 } } : {})
      : x.homes <= 10 ? null
        : board('765 ILCS 160/1-45', 30, 'members get a copy of the proposed yearly budget 30 to 60 days before the board adopts it, showing what goes to reserves, repairs and taxes', x.up > 15 ? { petition: { pct: 20, days: 14 } } : {}),
  },
  Indiana: { rule: (x) => x.kind === 'hoa' ? { mode: 'approve', pct: 50, base: 'voting', min: 10, law: 'IC § 32-25.5-3-3', says: 'the yearly budget needs a majority of the members attending a meeting, in person, by proxy or remotely. Without the quorum in your documents, the board may adopt a budget no larger than the last one, with a few exceptions' } : null },
  Kansas: { rule: () => board('K.S.A. § 58-4620', 10, 'owners get at least 10 days’ notice before the board meets on the yearly budget, and may comment before it acts') },
  Kentucky: { rule: (x) => x.kind !== 'hoa' ? null : x.up > 15
    ? veto('KRS § 381.797(7)', 10, 30, { overrides: true, says: `a budget more than 15 percent above last year goes to a special meeting of the owners, and it stands unless more than half of all owners reject it. ${LAST}` })
    : { ...board('KRS § 381.797(7)', 10, 'the board adopts the yearly budget and gives it to all owners within 30 days. Owners vote only if it is more than 15 percent above last year'), overrides: true } },
  Louisiana: { rule: (x) => x.kind === 'hoa' && x.homes > 25 ? { mode: 'approve', pct: 50, base: 'voting', min: 10, max: 60, law: 'La. R.S. § 9:1141.34(A)', says: 'the yearly budget takes effect only if owners ratify it by majority vote at a meeting. Until then the last ratified budget continues' } : null },
  Maine: { rule: (x) => x.kind === 'condo' ? veto('33 M.R.S. § 1603-103(c)', 10, 30) : null },
  Maryland: { rule: (x) => board(x.kind === 'condo' ? 'Md. Code, Real Prop. § 11-109.2' : 'Md. Code, Real Prop. § 11B-112.2', 30, 'owners get the proposed yearly budget at least 30 days before it is adopted at an open meeting') },
  Missouri: { rule: (x) => x.kind === 'condo' ? veto('RSMo § 448.3-103', 14, 30) : null },
  Nebraska: { rule: (x) => x.kind === 'condo' ? veto('Neb. Rev. Stat. § 76-861(c)', 14, 30) : null },
  Nevada: { rule: () => veto('NRS § 116.31151', 14, 30) },
  'New Hampshire': { rule: (x) => x.kind === 'condo' ? veto('RSA § 356-B:40-c', 10, 60, { pct: TWO_THIRDS, says: `the budget that sets the dues goes to a meeting of the owners, and it stands unless two-thirds of all owners reject it. ${LAST}` }) : null },
  'New Mexico': { rule: (x) => x.kind === 'condo' ? veto('NMSA § 47-7C-3(C)', 14, 30) : null },
  'North Carolina': { rule: (x) => veto(x.kind === 'condo' ? 'N.C.G.S. § 47C-3-103(c)' : 'N.C.G.S. § 47F-3-103(c)', 10, 60) },
  Ohio: { rule: (x) => x.kind === 'hoa' ? board('Ohio Rev. Code § 5312.10', 14, 'the board adopts the yearly budget. If your declaration limits the amount of dues, owners have to amend it before the board can go above that limit') : null },
  Oregon: { rule: (x) => board(x.kind === 'condo' ? 'ORS § 100.483' : 'ORS § 94.645', 14, 'the board adopts the yearly budget and gives every owner a summary within 30 days') },
  Pennsylvania: { rule: (x) => veto(x.kind === 'condo' ? '68 Pa.C.S. § 3303(b)' : '68 Pa.C.S. § 5303(b)', 10, 30, { says: 'owners get a copy of the budget, and more than half of all owners may reject it within 30 days after the board approves it' }) },
  'Puerto Rico': { rule: (x) => x.kind === 'condo' ? { mode: 'approve', pct: 50, base: 'voting', min: 10, law: 'Act 129-2020', says: 'the Council of Owners approves the yearly budget by majority at its meeting' } : null },
  'Rhode Island': { rule: (x) => x.kind === 'condo' ? veto('R.I. Gen. Laws § 34-36.1-3.03(c)', 14, 30) : null },
  'South Carolina': { rule: (x) => x.kind === 'hoa' ? board('S.C. Code § 27-30-140', 2, 'owners get at least 48 hours’ notice of a meeting that raises the yearly budget') : null },
  Texas: { rule: (x) => x.kind === 'hoa' ? board('Tex. Prop. Code § 209.0051', 10, 'the board votes on a dues increase only in an open meeting that owners were told about beforehand') : null },
  Utah: { rule: (x) => UTAH(x.kind === 'condo' ? 'Utah Code § 57-8-7.6' : 'Utah Code § 57-8a-215') },
  Vermont: { rule: () => veto('27A V.S.A. § 3-123(a)', 10, 60) },
  Virginia: { rule: (x) => board(x.kind === 'condo' ? 'Va. Code § 55.1-1965' : 'Va. Code § 55.1-1826', 14, 'the board makes the yearly budget and gives owners the budget or a summary before the fiscal year begins') },
  Washington: {
    rule: () => veto('RCW § 64.90.525(1)', 14, 50),
    summary: 'Washington lists what the budget must show: income and expenses by category, the dues per home and when they are due, what goes to reserves, whether you have a reserve study and how the budget compares with it, and the reserve shortfall or surplus per home.',
  },
  'West Virginia': { rule: () => veto('W. Va. Code § 36B-3-103(c)', 14, 30) },
};

/** 比现在涨百分之几。 */
export const riseOf = (now, monthly) => (now > 0 ? (monthly / now - 1) * 100 : Infinity);

/** 本州没写预算摘要要列什么时的通用说法：是建议，不说成法律要求。 */
const SUMMARY = 'Put a short yearly budget in this notice, so owners see what the dues pay for: income and expenses by category, what goes to reserves and how that amount was worked out.';
export const summaryNote = (state) => DUES[state]?.summary ?? SUMMARY;

/** 发起页上先告诉他本州这一步是什么（还没有名单，不说几户）。 */
export function stepLine(plan) {
  if (plan.mode === 'reject') return 'In your state the board proposes the amount and calls a meeting. It becomes the rule unless enough owners reject it.';
  if (plan.mode === 'approve') return 'In your case the amount becomes the rule only if owners approve it in a vote.';
  return 'In your case the board adopts the amount at an open meeting, after telling every owner.';
}
