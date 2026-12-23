// 协会管不管得着“公共街道”上的停车（2026-12-23，r/fuckHOA 11skltq：亚利桑那梅萨，兄弟的拖车停在门口市政街道上，市里允许 48 小时，协会照罚）。
// 5.5 万帖里明说公共、市、县街道停车的约 113 个。56 个辖区逐个查过，结论在 law-sweeps.mjs；这里只收读到原句的六个州。
// 三封业主信共用这一份：street-parking、fine-dispute、violation-response。
// 边界照条文写，不夸大：
//   亚利桑那只管 planned community，公寓不引；单行道和私人道路不算；2015 年前登记的小区，2025-06-30 前开会投票保留并登记的仍然有权，所以信里是要那次投票的记录，不是断言它没权。
//   内华达只管不设门禁的小区，而且协会仍可合理限制房车、船、拖车、商用车：这几种车不引，免得拿不利的条文去压人。
//   佛州只管独栋小区里的“个人车辆”（含皮卡），拖车、房车和船不引。
//   明尼苏达 2027-01-01 才生效：之前只请协会确认届时停止执行，不要求撤销已有的罚款。很多独栋小区不归 515B 管，所以写“如果适用”。
// 北卡 2026 年的草案有这一条，但通过的正式文本删掉了，所以不收。密苏里、新泽西只有判例，也不收。

/** @typedef {{ cite: string, url: string, law: string, asks: string[], close: string, fact: string, from?: string }} StreetRule */

const OWNER = 'If the association says this street is private, the recorded plat, deed or easement that shows it.';
const CLOSE = 'If the street is public, please withdraw the notice in writing and remove any fine for parking on it.';

/** @type {StreetRule} */
const AZ = {
  cite: 'A.R.S. §33-1818', url: 'https://www.azleg.gov/ars/33/01818.htm',
  law: 'Under A.R.S. §33-1818, once the developer no longer controls a planned community, its association has no authority over a two-way roadway owned by or dedicated to a governmental entity if the declaration was recorded after December 31, 2014. If it was recorded earlier, the association kept that authority only if, at a membership meeting called by June 30, 2025, a quorum voted and a majority chose to keep it, and the board was to record a document confirming it. Otherwise the existing regulations have expired.',
  asks: [
    'The date the declaration was recorded.',
    'If that was before January 1, 2015: the notice and minutes of the membership meeting on this question, the number of owners who voted, the result, and the recording number of the document confirming it.',
    OWNER,
  ],
  close: 'If the street is public and there was no such vote, please withdraw the notice in writing and remove any fine for parking on it.',
  fact: 'In Arizona an HOA lost its power over public two-way streets unless its declaration is from before 2015 and owners voted by June 30, 2025 to keep it (A.R.S. §33-1818). The letter asks for the record of that vote. Condominiums are not covered.',
};

/** @type {StreetRule} */
const NV = {
  cite: 'NRS §116.350', url: 'https://www.leg.state.nv.us/nrs/nrs-116.html',
  law: 'Under NRS §116.350, in a community that is not gated or enclosed and has no controlled access, the executive board shall not regulate, and the governing documents must not provide for regulating, a street whose right-of-way has been accepted by the State or a local government for public use. The exception in subsection 2 is for reasonable restrictions on recreational vehicles, watercraft, trailers and commercial vehicles.',
  asks: ['The provision the association relies on, and why §116.350 does not apply to this street.', OWNER],
  close: CLOSE,
  fact: 'In Nevada an HOA without gates may not regulate public streets (NRS §116.350). It may still reasonably restrict RVs, boats, trailers and commercial vehicles, so the letter does not cite this law for those.',
};

/** @type {StreetRule} */
const CO = {
  cite: 'C.R.S. §38-33.3-106.5(1)(d.5)', url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3',
  law: 'Under C.R.S. §38-33.3-106.5(1)(d.5), an association may not prohibit the use of a public right-of-way in accordance with the local government\'s rules, and may not require that a public right-of-way be used in a certain manner.',
  asks: ['The provision the association relies on, and why §38-33.3-106.5(1)(d.5) does not apply to this street.', 'Any city or county rule the association says was broken.', OWNER],
  close: CLOSE,
  fact: 'In Colorado an HOA may not prohibit parking on a public street that the city or county allows (C.R.S. §38-33.3-106.5(1)(d.5)). City and county parking rules still apply.',
};

const utah = (/** @type {string} */ rule, /** @type {string} */ declaration, /** @type {string} */ url) => /** @type {StreetRule} */ ({
  cite: `Utah Code ${rule}`, url,
  law: `Under Utah Code ${rule}, an association's rule may not impose a requirement or restriction on the use of a public street, and under ${declaration} neither may its declaration.`,
  asks: [`The provision the association relies on, and why ${rule} does not apply to this street.`, OWNER],
  close: CLOSE,
  fact: `In Utah neither an HOA rule nor its declaration may restrict the use of a public street (Utah Code ${rule}). City and county parking rules still apply.`,
});
const UT_HOA = utah('§57-8a-218(22)(b)', '§57-8a-212(4)(h)', 'https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf');
const UT_CONDO = utah('§57-8-8.1(13)(a)', '§57-8-10(9)(h)', 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf');

/** @type {StreetRule} */
const FL = {
  cite: 'Fla. Stat. §720.3075(3)', url: 'https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All',
  law: 'Under Fla. Stat. §720.3075(3), a homeowners\' association\'s documents may not preclude an owner, tenant, guest or invitee from parking a personal vehicle, including a pickup truck, in the driveway or in any other area where they have a right to park as governed by state, county and municipal regulations.',
  asks: ['The provision the association relies on, and why §720.3075(3) does not apply to a personal vehicle on this street.', OWNER],
  close: CLOSE,
  fact: 'In Florida an HOA may not stop you or a guest from parking a personal vehicle, pickups included, where state, county and city rules allow it (Fla. Stat. §720.3075(3)). It does not cover trailers, boats or RVs, or condominiums.',
};

const MN_FROM = '2027-01-01';
const mnLaw = 'if this community is governed by Minn. Stat. chapter 515B, §515B.3-107(f) gives the association no authority to regulate the parking of an owner, guest, tenant or invitee within an improved public right-of-way that a unit of government maintains and repairs, except to require compliance with the law.';
/** @type {StreetRule} */
const MN = {
  cite: 'Minn. Stat. §515B.3-107(f)', url: 'https://www.revisor.mn.gov/statutes/cite/515B.3-107', from: MN_FROM,
  law: `Since January 1, 2027, ${mnLaw}`,
  asks: ['The provision the association relies on, and why §515B.3-107(f) does not apply to this street.', OWNER],
  close: CLOSE,
  fact: 'In Minnesota, from January 1, 2027, an HOA governed by chapter 515B has no authority over parking on a street the city or county maintains (Minn. Stat. §515B.3-107(f)). Many communities of detached houses are outside that chapter.',
};
/** @type {StreetRule} 生效以前 */
const MN_BEFORE = {
  ...MN,
  law: `From January 1, 2027, ${mnLaw}`,
  asks: ['Written confirmation that the association will stop applying this rule to this street from January 1, 2027, or the reason it believes §515B.3-107(f) will not apply.', OWNER],
  close: 'With the law about to change, please close this notice without a fine.',
};

/** @type {Record<string, { hoa: StreetRule | null, condo: StreetRule | null, carsOnly?: boolean }>} */
const STATES = {
  Arizona: { hoa: AZ, condo: null },
  Colorado: { hoa: CO, condo: CO },
  Florida: { hoa: FL, condo: null, carsOnly: true },
  Minnesota: { hoa: MN, condo: MN },
  Nevada: { hoa: NV, condo: NV, carsOnly: true },
  Utah: { hoa: UT_HOA, condo: UT_CONDO },
};
export const STREET_STATES = Object.keys(STATES);
const now = () => new Date().toISOString().slice(0, 10);

/** 拖车、房车、船、商用车：有的州的条文不保护它们。 */
export const notACar = (/** @type {unknown} */ text) => /\b(trailers?|boats?|rvs?|campers?|motor ?homes?|recreational vehicles?|watercraft|jet ?skis?|commercial (vehicles?|trucks?|vans?)|(box|semi|dump|tow|work) ?trucks?|work vans?)\b/i.test(String(text ?? ''));

/** 该州的规定；没读到、对这种住宅或这种车不适用就是 null，信和页面都不提。
 * @returns {StreetRule | null} */
export function streetRule(/** @type {string} */ state, { condo = false, other = false, today = now() } = {}) {
  const s = Object.hasOwn(STATES, state) ? STATES[state] : null;
  if (!s || (other && s.carsOnly)) return null;
  const r = s[condo ? 'condo' : 'hoa'];
  return r?.from && today < r.from ? MN_BEFORE : r;
}

/** 罚款或通知说的是不是在街上停车。明说私人道路的不算。 */
export function aboutStreetParking(/** @type {unknown} */ text) {
  const x = String(text ?? '');
  return /\bpark(ed|ing|s)?\b/i.test(x) && !/\bprivate (street|road|drive|lane)/i.test(x)
    && /\b(on|in|along) (the |a |my |our )?((public|city|county|town|municipal|city-owned|residential) )*(street|road|roadway|curb)\b|\b(public|city|county|town|municipal) (street|road|roadway|right.of.way)|\bstreet[- ]park|\bon-street\b/i.test(x);
}

/** 罚款异议信和违规通知回信里的一段；不是街上停车、或该州没有规定时是空数组。 */
export function streetLines(/** @type {string} */ state, condo = false, text = '', today = now()) {
  const r = aboutStreetParking(text) ? streetRule(state, { condo, other: notACar(text), today }) : null;
  return r ? ['', `${r.law}`, `On that point, please send me: ${r.asks.map((a) => a[0].toLowerCase() + a.slice(1).replace(/\.$/, '')).join('; ')}. ${r.close}`] : [];
}
