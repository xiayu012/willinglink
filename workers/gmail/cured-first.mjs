/* 违规在听证前（或期限内）已经改好，就不能再罚的州（2026-12-23，r/fuckHOA 14yb2zk：佛州，过户前两天收到锈迹通知，已经洗过，物业说要等到过户以后的听证）。
 * 业主手里最有力的一句：已经改好，按这条法就罚不成，那这张通知为什么还开着。56 个辖区查过，结论在 law-sweeps/cured-before-fine.mjs；这里只收读到原句的。
 * 写法照原句的条件：得州半年内通知过的、不能改正的不算；犹他一年内再犯的不算；俄亥俄独栋小区只写“如果适用”。
 * hoa、condo 分开；null 表示那一种没有读到。 */

const both = (/** @type {string} */ x) => ({ hoa: x, condo: x });

/** @type {Record<string, { hoa: string | null, condo: string | null }>} */
const STATES = {
  California: both('Under Cal. Civ. Code §5855(c), a member must have the opportunity to cure the violation before the meeting, and the board may not impose discipline if the member cures it before the meeting.'),
  Colorado: both('If this community is governed by the Colorado Common Interest Ownership Act, C.R.S. §38-33.3-209.5(1.7)(b)(IV) provides that when an owner cures within the time to cure and sends notice with visual evidence, the violation is deemed cured on the date the notice is sent. If no photo is sent, the association must inspect as soon as practicable.'),
  Florida: { hoa: 'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.305(2)(e) provides that if a violation has been cured before the hearing, a fine or suspension may not be imposed.', condo: null },
  Idaho: { hoa: 'Under Idaho Code §55-3206(2), if the member begins resolving the violation before the meeting on the fine, no fine may be imposed as long as the member continues to address it in good faith until it is fully resolved.', condo: null },
  Maryland: {
    hoa: 'Under Md. Code, Real Prop. §11B-111.10(b), before a fine the association must send a written demand that, for a continuing violation, gives at least 15 days in which it may be abated without further sanction, unless the declaration or bylaws state otherwise.',
    condo: 'Under Md. Code, Real Prop. §11-113(b), before a fine the condominium must send a written demand that, for a continuing violation, gives at least 15 days in which it may be abated without further sanction, unless the declaration or bylaws state otherwise.',
  },
  Nevada: both('If this community is governed by NRS chapter 116, §116.31031(4)(b) does not allow a fine unless the owner was given written notice with the proposed action to cure, a clear photograph where one is possible, and a reasonable opportunity to cure or to contest the violation at the hearing.'),
  Ohio: {
    hoa: 'If this community is governed by Ohio Revised Code chapter 5312, §5312.11(C)(5) requires the notice to give a reasonable date by which the owner must cure a continuing violation to avoid the charge, if an opportunity to cure applies.',
    condo: 'Under Ohio Revised Code §5311.081(C)(1)(e), the notice must give a reasonable date by which the unit owner must cure the violation to avoid the charge.',
  },
  Texas: { hoa: 'If this association is governed by Texas Property Code chapter 209, §209.006(e) provides that if the owner cures the violation before the cure period in the notice ends, a fine may not be assessed for it. This does not cover a violation that cannot be cured, a threat to health or safety, or one the owner had notice of in the preceding six months.', condo: null },
  Utah: {
    hoa: 'Under Utah Code §57-8a-208(2), the association must first give a written warning with at least 48 hours to cure a continuing violation, and may fine for it only if it is not cured in that time or the same rule is broken again within a year.',
    condo: 'Under Utah Code §57-8-37(2), the association must first give a written warning with at least 48 hours to cure a continuing violation, and may fine for it only if it is not cured in that time or the same rule is broken again within a year.',
  },
  Virginia: {
    hoa: 'If this community is governed by the Virginia Property Owners\' Association Act, §55.1-1819(C) requires a reasonable opportunity to correct the violation after written notice, and a hearing if it remains uncorrected, before any charge.',
    condo: 'Under the Virginia Condominium Act, §55.1-1959(C) requires a reasonable opportunity to correct the violation after written notice, and a hearing if it remains uncorrected, before any charge.',
  },
};
export const CURED_STATES = Object.keys(STATES);

/** 信里的一段；该州或该类房子没有，就是空数组。 */
export function curedLines(/** @type {string} */ state, condo = false) {
  const line = Object.hasOwn(STATES, state) ? STATES[state][condo ? 'condo' : 'hoa'] : null;
  return line ? ['', line] : [];
}
