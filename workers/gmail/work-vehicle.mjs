/* 工作用车、单位配的车停在自己家：哪些州的法律不许协会禁（2026-12-23，r/fuckHOA zmpdss：丈夫的公司车是普通轿车，门上有标志，
 * 协会让他买磁贴盖住，又打电话给他的雇主要求罩车衣。佛州 2024 年起的法条写明有没有标志都不许禁，信和网站 AI 却都没提）。
 * 56 个辖区的结论在 law-sweeps.mjs；这里只收读到原句的。条件照原文写进信里，不替业主断言他的车符合。
 * 宽的（佛州独栋、犹他、明尼苏达）管普通工作车；窄的只管警车、消防、急救或公用事业单位的车，业主的话里提到才引，免得给水管工的皮卡引警车的法。
 * 内华达允许协会要雇主的书面确认，页面上告诉业主，不写进信里。
 * 三封业主信（vehicle-rule、violation-response、fine-dispute）共用这一份。 */

/** @typedef {{ covers: ('any' | 'police' | 'fire' | 'ems' | 'utility')[], cite: string, url: string, law: string, tip?: string }} VehicleLaw */

const UTAH = 'an association may not restrict a person from parking an operable vehicle in a driveway where it has a legal right to park, unless it is a commercial vehicle as defined in §72-9-102, a motor home, a trailer or another type listed there. A rule may require parking in the garage first.';
const ILLINOIS = 'an association may not classify a marked law enforcement vehicle assigned to an officer, or a marked firefighter vehicle assigned to a firefighter, as a commercial vehicle and restrict it on that basis, as long as it does not exceed 12,000 pounds. A provision that does so is void and unenforceable.';

const FL_HOA = {
  covers: ['any'], cite: 'Fla. Stat. §720.3075(3)(d)', url: 'https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All',
  law: 'Under Fla. Stat. §720.3075(3)(d), homeowners\' association documents may not prohibit an owner, tenant or guest from parking a work vehicle in the owner\'s driveway, "regardless of any official insignia or visible designation", unless it is a commercial motor vehicle as defined in §320.01(25). That definition starts at 26,001 pounds or three axles. The same paragraph protects a personal vehicle, including a pickup truck.',
  tip: 'You do not need to cover a logo to be protected by this law.',
};
const FL_CONDO = {
  covers: ['police'], cite: 'Fla. Stat. §718.129', url: 'https://flsenate.gov/Laws/Statutes/2026/Chapter718/All',
  law: 'Under Fla. Stat. §718.129, a condominium association may not prohibit a law enforcement officer who is an owner, tenant or guest from parking an assigned law enforcement vehicle where that person otherwise has a right to park.',
};
const MN = {
  covers: ['any'], cite: 'Minn. Stat. §515B.3-107(f)', url: 'https://www.revisor.mn.gov/statutes/cite/515B.3-107',
  law: 'If this community is governed by Minnesota Statutes chapter 515B: from January 1, 2027, under §515B.3-107(f), an owner or resident must be permitted to park a personal or work vehicle on the part of the owner\'s property, or of the limited common element allocated to the unit, that was made for parking vehicles, provided it does not encroach on another owner\'s property, block a pedestrian walkway or interfere with maintenance.',
};
const UT_HOA = {
  covers: ['any'], cite: 'Utah Code §57-8a-218(20) and §57-8a-212(4)(f)', url: 'https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf',
  law: `Under Utah Code §57-8a-218(20) for rules and §57-8a-212(4)(f) for declarations, ${UTAH}`,
};
const UT_CONDO = {
  covers: ['any'], cite: 'Utah Code §57-8-8.1(11) and §57-8-10', url: 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf',
  law: `Under Utah Code §57-8-8.1(11) for rules and §57-8-10 for declarations, ${UTAH}`,
};
const AZ = {
  covers: ['police', 'fire', 'ems', 'utility'], cite: 'A.R.S. §33-1809(A)', url: 'https://www.azleg.gov/ars/33/01809.htm',
  law: 'Under A.R.S. §33-1809(A), a planned community may not prohibit a resident from parking a vehicle on a street or driveway there if the job requires it to be available at home at designated periods and it carries the employer\'s emblem or other visible designation, when it is a public safety agency\'s vehicle rated at 10,000 pounds or less, or the vehicle of a utility that must prepare for emergency deployments, rated at 20,000 pounds or less.',
};
const NV = {
  covers: ['police', 'fire', 'ems', 'utility'], cite: 'NRS §116.350(3)', url: 'https://www.leg.state.nv.us/nrs/nrs-116.html',
  law: 'Under NRS §116.350(3), an association may not prohibit an owner or an owner\'s tenant from parking at home a law enforcement or emergency services vehicle owned by a government agency, or a utility service vehicle rated at 20,000 pounds or less, when the job requires bringing it home to respond to requests for those services.',
  tip: 'The association may ask for written confirmation from your employer that you qualify, so have it ready.',
};
const CO = {
  covers: ['police', 'fire', 'ems'], cite: 'C.R.S. §38-33.3-106.5(1)(d)', url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3',
  law: 'Under C.R.S. §38-33.3-106.5(1)(d), an association may not prohibit parking an emergency vehicle that an occupant\'s job or volunteer fire department requires at home, if it is rated at 10,000 pounds or less, carries the emergency service provider\'s emblem, and does not obstruct emergency access or other residents\' reasonable use of the streets, driveways and guest parking.',
};
const NJ = {
  covers: ['police'], cite: 'N.J.S.A. §45:22A-48.5', url: 'https://www.hopb.co/new-jersey-planned-real-estate-development-full-disclosure-act-predfda-chapter-45-22a-21',
  law: 'Under N.J.S.A. §45:22A-48.5, a planned real estate development may not adopt or enforce a rule that prohibits an owner, resident or visitor from parking a law enforcement vehicle because it is one, or because it is interpreted to be a commercial vehicle.',
};
const IL_HOA = {
  covers: ['police', 'fire'], cite: '765 ILCS 160/1-73', url: 'https://www.ilga.gov/legislation/ILCS/details?ActID=3273&ActName=Common+Interest+Community+Association+Act',
  law: `From January 1, 2027, under the Common Interest Community Association Act, 765 ILCS 160/1-73, ${ILLINOIS}`,
};
const IL_CONDO = {
  covers: ['police', 'fire'], cite: '765 ILCS 605/18.14', url: 'https://ilga.gov/Legislation/ILCS/Articles?ActID=2200&ChapterID=62',
  law: `From January 1, 2027, under the Condominium Property Act, 765 ILCS 605/18.14, ${ILLINOIS}`,
};

/** @type {Record<string, { hoa?: VehicleLaw, condo?: VehicleLaw }>} */
const STATES = /** @type {any} */ ({
  Florida: { hoa: FL_HOA, condo: FL_CONDO },
  Minnesota: { hoa: MN, condo: MN },
  Utah: { hoa: UT_HOA, condo: UT_CONDO },
  // 亚利桑那只读到 planned community 有这一条，公寓法里没有。
  Arizona: { hoa: AZ },
  Nevada: { hoa: NV, condo: NV },
  Colorado: { hoa: CO, condo: CO },
  'New Jersey': { hoa: NJ, condo: NJ },
  Illinois: { hoa: IL_HOA, condo: IL_CONDO },
});
export const VEHICLE_LAW_STATES = Object.keys(STATES);
/** 该州的规定；没有就是 null。 */
export const vehicleLaw = (/** @type {string} */ state, condo = false) => (Object.hasOwn(STATES, state) ? STATES[state][condo ? 'condo' : 'hoa'] ?? null : null);

const OFFICIAL = {
  police: /\b(police|patrol (car|vehicle)|squad car|sheriff|deputy|trooper|law enforcement|cruiser)\b/i,
  fire: /\bfire ?(fighters?|truck|engine|department|dept|chief|marshal|vehicle)\b/i,
  ems: /\b(ambulance|paramedic|emts?|first responder|emergency (services? )?vehicle)\b/i,
  utility: /\b(utility (company|truck|van|vehicle|service)|(electric|gas|water|power|phone|cable) (company|utility|department|district))\b/i,
};
const CAR = '(cars?|trucks?|vans?|vehicles?|suvs?|pick-?ups?)';
const WORK = new RegExp(`\\b(work|company|commercial|business|fleet|service|employer'?s) ${CAR}\\b|\\bpick-?ups?\\b|\\b${CAR}\\b.{0,60}\\b(logos?|lettering|signage|decals?|for work)\\b|\\b(logos?|lettering|signage|decals?)\\b.{0,60}\\b${CAR}\\b`, 'i');
/** 不是“这种车能不能停”的事：房车、拖车、船、不能开的车、大型工程车，或别人的车。单数才算，规则原文里的“no trailers”不算。 */
const NOT_THIS = /\b(rv|camper|motor ?home|trailer|boat|semi|dump truck|bucket truck|box truck|inoperable|unregistered|expired|does not run|doesn't run|(contractor|landscaper|neighbor)'?s|delivery|moving) ?\b/i;
const ELSEWHERE = /\b(on|in|along|across|blocking) (the |a |an |our |my )?(\w+ )?(street|road|curb|grass|lawn|yard|side ?walk|fire lane|guest|visitor|common)\b/i;

/** 这件事用不用得上该州的规定。said 是业主自己写的车、地点和说法。 */
export function vehicleLawFor({ state = '', condo = false, kind = '', said = '' }) {
  const f = vehicleLaw(state, condo);
  if (!f || ['rv', 'boat', 'inoperable'].includes(kind) || NOT_THIS.test(said)) return null;
  const official = Object.entries(OFFICIAL).filter(([, re]) => re.test(said)).map(([k]) => k);
  if (!f.covers.includes('any')) return f.covers.some((c) => official.includes(c)) ? f : null;
  if (ELSEWHERE.test(said) && !/driveway/i.test(said)) return null;
  return kind === 'work' || official.length || WORK.test(said) ? f : null;
}

/** 通知和罚款两封信里的一段：法条，请对方撤销或说清哪里不符，并一起告诉收到同样通知的邻居。用不上时是空数组。 */
export function vehicleLawLines(/** @type {{ state?: string, condo?: boolean, said?: string }} */ p) {
  const f = vehicleLawFor(p);
  return f ? ['', `${f.law} Please confirm in writing that this is withdrawn, or tell me which part of that law my vehicle falls outside. If other owners were sent the same kind of notice, please tell them too.`] : [];
}

/** 页面上和给网站 AI 看的一句：填了州就告诉他这个州怎么说。 */
export function vehicleLawNote(/** @type {{ state?: string, condo?: boolean, kind?: string }} */ { state = '', condo = false, kind = '' }) {
  const f = ['rv', 'boat', 'inoperable'].includes(kind) ? null : vehicleLaw(state, condo);
  return f ? [f.law, f.tip].filter(Boolean).join(' ') : null;
}
