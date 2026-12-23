// 业主有权按用途使用公共部分（人行道、小路、草坪）：哪些州的法律这么写（2026-12-23，r/fuckHOA 16skwok：
// 公寓小区不许在人行道遛狗，只准走有车经过的窄车道；协会还说规定随它改）。
// 56 个辖区的结论在 law-sweeps.mjs；这里只收读到原句、而且条文没有写“受协会规则约束”的。写了的（康州、特拉华、内华达、佛蒙特、华盛顿州）对业主没有推动力，不引。
// 已被新公寓法取代、只管老楼盘的旧法（阿拉斯加、康州、缅因、明尼苏达、北卡、内布拉斯加、新罕布什尔、新墨西哥、罗德岛、田纳西、肯塔基、西弗吉尼亚等）业主分不清自己归哪部，也不引。
// 董事会可以管公共部分，信里照直承认；只有科罗拉多写明不得“不合理地”限制。

/** @typedef {{ cite: string, text: string }} CommonUse */
const may = (/** @type {string} */ cite, what = 'common elements', who = 'unit owner') => ({ cite, text: `${cite} says that each ${who} may use the ${what} in accordance with the purpose for which they are intended, without encroaching on the rights of the other owners.` });
const CO = { cite: 'C.R.S. §38-33.3-302.5(1)', text: 'C.R.S. §38-33.3-302.5(1) says that in regulating the use of common elements an association "shall preserve and protect unit owners\' ability to use and enjoy common elements and shall not unreasonably restrict or prohibit unit owners\' access to, or enjoyment of, any common element".' };

/** @type {Record<string, { hoa?: CommonUse, condo?: CommonUse }>} */
const STATES = {
  Arkansas: { condo: may('Arkansas Code §18-13-114(b)', 'elements held in common', 'co-owner') },
  Colorado: { hoa: CO, condo: CO },
  Florida: {
    hoa: { cite: 'Fla. Stat. §720.304(1)', text: 'Fla. Stat. §720.304(1) says that all common areas serving a homeowners\' association "shall be available to parcel owners" and their invited guests "for the use intended for such common areas". The association may adopt reasonable rules about that use.' },
    condo: may('Fla. Stat. §718.106(3)'),
  },
  Indiana: { condo: may('Indiana Code §32-25-4-3(f)', 'common areas and facilities') },
  Kansas: { condo: may('K.S.A. §58-3106(d)', 'common areas and facilities', 'apartment owner') },
  Massachusetts: { condo: may('Massachusetts General Laws chapter 183A, §5(d)', 'common areas and facilities') },
  Montana: { condo: may('Montana Code §70-23-503') },
  'New Jersey': { condo: { cite: 'N.J.S.A. §46:8B-6', text: 'N.J.S.A. §46:8B-6 gives each unit owner the right, in common with all other unit owners, to use the common elements "in accordance with the reasonable purposes for which they are intended without encroaching upon the lawful rights of the other unit owners".' } },
  'New York': { condo: may('New York Real Property Law §339-i(4)') },
  Ohio: { condo: may('Ohio Revised Code §5311.04(F)') },
  Oklahoma: { condo: may('Oklahoma Statutes title 60, §507') },
  Oregon: { condo: may('ORS §100.540(1)') },
  'South Carolina': { condo: may('South Carolina Code §27-31-80', 'elements held in common', 'co-owner') },
  'U.S. Virgin Islands': { condo: may('28 V.I.C. §905(d)', 'common areas and facilities', 'apartment owner') },
  Utah: { condo: may('Utah Code §57-8-7(5)', 'common areas and facilities') },
};
export const COMMON_USE_STATES = Object.keys(STATES);
export const COMMON_USE_CONDO = COMMON_USE_STATES.filter((s) => STATES[s].condo && STATES[s].condo !== STATES[s].hoa);

/** 该州的规定；没有就是 null。 */
export const commonUse = (/** @type {string} */ state, condo = false) => (Object.hasOwn(STATES, state) ? STATES[state][condo ? 'condo' : 'hoa'] ?? null : null);
