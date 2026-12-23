// 欠会费的账交给催收公司或律师，花的钱能不能加到欠费业主头上（2026-12-23，r/HOA 12hsqcd：西雅图 12 户公寓的会长，
// 只看到“律师费可以转给欠费业主”，不敢用催收公司）。华州的定义写的是“全部催收费用，包括律师费”，催收公司也算。
// 56 个辖区的结论和条文原句在 law-sweeps/collection-costs.mjs；这里只放读到原句、说得清是哪一种的。
//   yes     条文把催收费用列为业主该付的（或列进留置权担保的数额）
//   docs    要协会自己的文件写了才行
//   lawyer  条文只点名律师费，没点催收公司
//   notice  先寄通知，合同也有条件（德州）
//   capped  可以收，但有上限
// says 写进给欠费业主的信；board 给董事看。没列的州：两边都只说“文件或法律允许时”。
const yes = (/** @type {string} */ cite, /** @type {string} */ board = '') => ({ mode: 'yes', cite, says: `Under ${cite}, the reasonable cost of collecting can be added to what you owe.`, board: `${cite} counts the cost of collecting, not only attorney fees.${board ? ` ${board}` : ''}` });
const docs = (/** @type {string} */ cite, /** @type {string} */ says, /** @type {string} */ board) => ({ mode: 'docs', cite, says, board });
const carolina = (/** @type {string} */ cite) => docs(cite, 'A collection fee is added only if our declaration expressly allows it.', `${cite}: no collection fee may be charged to an owner unless the declaration expressly allows it. Read yours first.`);
const lawyer = (/** @type {string} */ cite) => ({ mode: 'lawyer', cite, says: '', board: `${cite} names attorney fees for collecting assessments, and says nothing about a collection agency. Unless your documents cover the agency’s fee, expect the association to pay it.` });
const colorado = { mode: 'capped', cite: 'C.R.S. 38-33.3-123(1)(a)', says: 'Under C.R.S. 38-33.3-123(1)(a), the actual cost of collecting can be added to what you owe.', board: 'C.R.S. 38-33.3-123(1)(a) lets the association recover its actual collection costs. Attorney fees are capped at $5,000 or half of the assessments and money owed, whichever is less.' };
const nevada = { mode: 'capped', cite: 'NRS 116.310313', says: 'Under NRS 116.310313, reasonable fees to cover the cost of collecting can be added to what you owe.', board: 'NRS 116.310313 allows reasonable fees for the cost of collecting, whoever collects, and the state commission sets the amounts by regulation. Look up the current amounts before you sign with an agency.' };
const texas = { mode: 'notice', cite: 'Tex. Prop. Code 209.0064', says: '', board: 'Tex. Prop. Code 209.0064: the owner pays a collection agent’s fees only after a certified letter that lists each amount, explains the payment plan and gives at least 45 days. The owner pays none of them if the agent’s fee depends on what it recovers, or if the association does not have to pay all of it. So do not sign a “no recovery, no fee” contract if you want the owner to pay.' };

/** @type {Record<string, { hoa?: any, condo?: any }>} */
export const COLLECTION_COSTS = {
  Arizona: { hoa: yes('A.R.S. 33-1802(2)', 'Attorney fees count only if a court awards them.') },
  California: { hoa: yes('Civil Code 5650(b)'), condo: yes('Civil Code 5650(b)') },
  Colorado: { hoa: colorado, condo: colorado },
  'District of Columbia': { condo: yes('D.C. Code 42-1903.13(a)') },
  Florida: { hoa: yes('Fla. Stat. 720.3085(1)(a)'), condo: yes('Fla. Stat. 718.116(5)(b)') },
  Georgia: { hoa: docs('O.C.G.A. 44-3-232(b)', '', 'O.C.G.A. 44-3-232(b) covers the costs of collection, but only to the extent your recorded declaration says so. Read it first.') },
  Hawaii: { hoa: yes('HRS 421J-10(a)') },
  Illinois: { condo: yes('765 ILCS 605/9(g)(1)') },
  Kentucky: { condo: yes('KRS 381.9193', 'Your declaration can say otherwise.') },
  Maryland: { condo: yes('Md. Code, Real Prop. 11-110(d)') },
  Massachusetts: { condo: yes('G.L. c. 183A, section 6(b)') },
  Michigan: { condo: yes('MCL 559.208(1)', 'It has to be in accordance with your condominium documents.') },
  Minnesota: { hoa: yes('Minn. Stat. 515B.3-115(e)(4)'), condo: yes('Minn. Stat. 515B.3-115(e)(4)') },
  Missouri: { condo: yes('RSMo 448.3-116(7)', 'The costs are not part of the association’s lien.') },
  Nevada: { hoa: nevada, condo: nevada },
  'New Hampshire': { condo: yes('RSA 356-B:46') },
  'New Jersey': { condo: yes('N.J.S.A. 46:8B-21') },
  'North Carolina': { hoa: carolina('N.C.G.S. 47F-3-116(h)'), condo: carolina('N.C.G.S. 47C-3-116(h)') },
  Ohio: { hoa: yes('R.C. 5312.12'), condo: docs('R.C. 5311.18', '', 'R.C. 5311.18 covers collection costs if your declaration, bylaws or rules authorize them. Read them first.') },
  Oregon: { hoa: lawyer('ORS 94.630(1)(n)'), condo: lawyer('ORS 100.405(4)(k)') },
  'Rhode Island': { condo: yes('R.I. Gen. Laws 34-36.1-3.16') },
  Texas: { hoa: texas },
  Utah: { hoa: yes('Utah Code 57-8a-301(1)', 'Your declaration can say otherwise.'), condo: yes('Utah Code 57-8-49(2)', 'The section is about a foreclosure without a court.') },
  Washington: { hoa: yes('RCW 64.90.010', 'Chapter 64.90 does not yet reach every older community, so check that it covers yours.'), condo: yes('RCW 64.34.364(14)', 'It applies whether or not there is a lawsuit, and the newer RCW 64.90.010 says “all costs of collection”.') },
  Wisconsin: { condo: yes('Wis. Stat. 703.165(3)') },
};

/** @param {string} state @param {string} kind */
export const collectionCosts = (state, kind = 'hoa') => COLLECTION_COSTS[state]?.[kind === 'condo' ? 'condo' : 'hoa'] ?? null;

/** 给董事看的一句：谁出催收的钱。 @param {string} state @param {string} kind */
export function costNote(state, kind = 'hoa') {
  const r = collectionCosts(state, kind);
  if (r) return r.board;
  return state
    ? `We have not found a statute in ${state} that says who pays a collection agency for this kind of community. Look for “costs of collection” in your declaration, and do not add the fee to the account without it.`
    : 'It depends on the state and your documents. Choose the state above.';
}
