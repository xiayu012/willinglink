// 听证之前，协会能不能把律师费算到业主头上（2026-12-23，r/fuckHOA 1xh4222：业主反复要听证，董事会回信说再写信就转律师、律师费全由你付）。
// 业主最怕的就是这句，一怕就不敢再要听证。56 个辖区查过，结论在 law-sweeps.mjs；这里只收读到原句的，按原句的条件写，不说“你们永远不能收”。
// 每封异议信都写，不等业主说自己被吓唬过：这一句对没被吓唬的人也有用。听证已经开过的（hearing 为 done）不写，条件已经过了。
// 亚利桑那的同类规定（A.R.S. 33-1803(E)、33-1242(D)）已经在 law-notes.mjs 的 VIOLATION_AZ 里，这里不重复。
// 明尼苏达 2027-01-01 起换新条文（2026 Laws ch. 82），这里写的是新旧两版都成立的那部分。佛州、得州、爱达荷、乔治亚这条只管独栋小区，不管公寓。
const NONE_BEFORE = 'Please confirm in writing that no attorney\'s fees have been or will be charged to me for this matter before then.';

/** @type {Record<string, { condo: boolean, line: string }>} */
const STATES = {
  Texas: { condo: false, line: `If this association is governed by Texas Property Code chapter 209, §209.008(b) provides that an owner is not liable for attorney's fees the association incurs on a matter described in the violation notice before the hearing on it ends or, if no hearing is requested, before the deadline to request one. ${NONE_BEFORE}` },
  Florida: { condo: false, line: `If this is a homeowners' association governed by Florida Statutes chapter 720, §720.305(2)(f) and (g) provide that attorney fees may not be awarded against the parcel owner based on actions the board took before the date set for the fine to be paid, and may not begin to accrue until that date and the time for an appeal have passed. ${NONE_BEFORE}` },
  Idaho: { condo: false, line: `Under Idaho Code §55-3206(4), attorney's fees and costs may not accrue or be assessed or collected by a homeowner's association until it has complied with that section, including written notice at least 30 days before the meeting where a fine is voted on, and the member has failed to address the violation. ${NONE_BEFORE}` },
  Minnesota: { condo: true, line: 'If this community is governed by Minnesota Statutes chapter 515B, §515B.3-102(a)(11) does not allow attorney fees and costs to be charged to an owner who disputes a fine and requests a hearing if the board does not then adopt a resolution upholding the fine. Please confirm in writing that none will be charged to me for this matter unless that happens.' },
  Colorado: { condo: true, line: 'If this community is governed by the Colorado Common Interest Ownership Act, C.R.S. §38-33.3-209.5(3) provides that if the fact-finding process does not hold the owner responsible, the association may not put any of its costs or attorney fees for the claim on the owner\'s account. Please confirm in writing that none will be charged to me for this matter before that process is finished.' },
  Georgia: { condo: false, line: 'If this community is governed by the Georgia Property Owners\' Association Act, O.C.G.A. §44-3-235(d) provides that, except in an emergency, before an association may collect attorney\'s fees it must send the lot owner written notice of the outstanding fines or fees by certified mail or statutory overnight delivery, allow 30 days from receipt to pay, and give an itemized list of the fees claimed. Please confirm in writing that no attorney\'s fees will be charged to me for this matter without those steps.' },
};
export const FEE_STATES = Object.keys(STATES);

/** 信里的一段；该州没有、或只管独栋而这是公寓，就是空数组。 */
export function feeLines(/** @type {string} */ state, condo = false) {
  const f = Object.hasOwn(STATES, state) ? STATES[state] : null;
  return f && (f.condo || !condo) ? ['', f.line] : [];
}
