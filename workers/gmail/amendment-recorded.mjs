/* 修改章程（declaration、master deed）要登记才生效（2026-12-23，r/HOA 1dxv3mp：亚利桑那公寓，买房前拿到的文件写着能养狗，
 * 搬进来才听说年会 11 比 9 通过了禁养，会长说不清登没登记）。56 个辖区逐个查过法条库，结论在 law-sweeps/amendment-recorded.mjs；这里只收读到原句的。
 * condo 只管共管公寓，hoa 只管独栋或联排小区；两样都写的州两样都有。只写了“应当登记”、没写不登记就不生效的州不收。 */

const effective = 'takes effect only when it is recorded';
const valid = 'is not valid unless it is recorded';
/** @typedef {{ cite: string, url: string, says?: string }} AmendmentLaw */
const both = (/** @type {string} */ cite, /** @type {string} */ url, says = effective) => ({ condo: { cite, url, says }, hoa: { cite, url, says } });
const condo = (/** @type {string} */ cite, /** @type {string} */ url, says = effective) => ({ condo: { cite, url, says } });

/** @type {Record<string, { condo?: AmendmentLaw, hoa?: AmendmentLaw }>} */
const STATES = {
  Alabama: condo('Ala. Code §35-8A-217(c)', 'https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a'),
  Alaska: both('Alaska Stat. §34.08.250(c)', 'https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995'),
  Arizona: condo('A.R.S. §33-1227(C)', 'https://www.hopb.co/arizona-condominium-act-33-1201'),
  Colorado: both('C.R.S. §38-33.3-217(3)', 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3'),
  Connecticut: both('Conn. Gen. Stat. §47-236(c)', 'https://www.cga.ct.gov/current/pub/chap_828.htm'),
  Delaware: both('25 Del. C. §81-217(c)', 'https://delcode.delaware.gov/title25/c081/sc02/'),
  Florida: {
    condo: { cite: 'Fla. Stat. §718.110(3)', url: 'https://www.hopb.co/florida-condominium-act-chapter-718', says: 'is effective when it is recorded in the public records of the county' },
    hoa: { cite: 'Fla. Stat. §720.306(1)(e)', url: 'https://flsenate.gov/Laws/Statutes/2025/720.306', says: 'is effective when it is recorded in the public records of the county' },
  },
  Georgia: {
    condo: { cite: 'O.C.G.A. §44-3-93', url: 'https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3', says: effective },
    hoa: { cite: 'O.C.G.A. §44-3-226', url: 'https://www.hopb.co/georgia-property-owners-association-act-title-44-chapter-3-article-6', says: effective },
  },
  Idaho: condo('Idaho Code §55-1506', 'https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15'),
  Illinois: {
    condo: { cite: '765 ILCS 605/17(a)', url: 'https://ilga.gov/Legislation/ILCS/Articles?ActID=2200&ChapterID=62', says: valid },
    hoa: { cite: '765 ILCS 160/1-20(a)', url: 'https://www.ilga.gov/legislation/ILCS/details?ActID=3273&ActName=Common+Interest+Community+Association+Act', says: valid },
  },
  Indiana: condo('Ind. Code §32-25-8-3(b)', 'https://iga.in.gov/ic/2026/Title_32/Article_25.pdf', valid),
  Kansas: condo('K.S.A. §58-3115(a)', 'https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31', valid),
  Maine: condo('33 M.R.S. §1602-117(c)', 'https://www.hopb.co/maine-condominium-act-title-33-chapter-31'),
  Maryland: condo('Md. Code, Real Prop. §11-103(c)', 'https://www.hopb.co/maryland-condominium-act-title-11', 'becomes effective on recordation'),
  Minnesota: both('Minn. Stat. §515B.2-118(c)', 'https://www.revisor.mn.gov/statutes/cite/515B/full'),
  Missouri: condo('Mo. Rev. Stat. §448.2-117', 'https://revisor.mo.gov/main/ViewChapter.aspx?chapter=448'),
  Nebraska: condo('Neb. Rev. Stat. §76-854(c)', 'https://nebraskalegislature.gov/laws/laws-index/chap76-full.html'),
  Nevada: both('NRS §116.2117(3)', 'https://www.leg.state.nv.us/NRS/NRS-116.html'),
  'New Hampshire': condo('RSA §356-B:34', 'https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm'),
  'New Jersey': condo('N.J.S.A. §46:8B-9(j)', 'https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b', 'must be recorded before it becomes effective'),
  'New Mexico': condo('NMSA §47-7B-17(C)', 'https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d'),
  'New York': condo('Real Property Law §339-s(1)', 'https://newyork.public.law/laws/n.y._real_property_law_article_9-b', valid),
  'North Carolina': {
    condo: { cite: 'N.C.G.S. §47C-2-117(c)', url: 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_47C.html', says: effective },
    hoa: { cite: 'N.C.G.S. §47F-2-117(c)', url: 'https://www.hopb.co/north-carolina-hoa-laws-planned-community-act-chapter-47f', says: effective },
  },
  Ohio: { hoa: { cite: 'Ohio Rev. Code §5312.05(A)', url: 'https://codes.ohio.gov/ohio-revised-code/chapter-5312', says: 'is not effective until it is filed with the county recorder' } },
  Oregon: condo('ORS §100.135(2)', 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html', 'is not effective unless the owners approved it as that section requires and it is certified by the association and recorded'),
  Pennsylvania: {
    condo: { cite: '68 Pa.C.S. §3219(c)', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.032..HTM', says: effective },
    hoa: { cite: '68 Pa.C.S. §5219(c)', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.052..HTM', says: effective },
  },
  'Rhode Island': condo('R.I. Gen. Laws §34-36-12(a)', 'https://www.allcondolaw.com/wp-content/uploads/2026/07/The-Rhode-Island-Condominium-Ownership-Act.pdf', valid),
  Tennessee: condo('Tenn. Code §66-27-317(c)', 'https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5'),
  Utah: condo('Utah Code §57-8-12(1)', 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.xml', valid),
  Vermont: both('27A V.S.A. §2-117(c)', 'https://legislature.vermont.gov/statutes/fullchapter/27A/002'),
  Virginia: {
    condo: { cite: 'Va. Code §55.1-1934(D)', url: 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/', says: 'is effective when it is recorded together with the certification that section requires' },
    hoa: { cite: 'Va. Code §55.1-1829(F)', url: 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/', says: 'becomes effective when it is recorded together with the certification that section requires' },
  },
  Washington: both('RCW §64.90.285(3)', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true'),
  'West Virginia': both('W. Va. Code §36B-2-117(c)', 'https://code.wvlegislature.gov/email/36B/'),
};
export const AMENDMENT_STATES = Object.keys(STATES);
/** 只有公寓有这一条的州：页面要问一句是不是公寓。 */
export const AMENDMENT_CONDO_ONLY = AMENDMENT_STATES.filter((s) => !STATES[s].hoa);
export const amendmentLaw = (/** @type {string} */ state, isCondo = false) => (Object.hasOwn(STATES, state) ? STATES[state][isCondo ? 'condo' : 'hoa'] ?? null : null);

/** 业主信里的一句；没读到该州规定就是空。各州老小区可能归另一部法管，所以请对方说清适用哪一部。 */
export function amendmentLawLine(/** @type {string} */ state, isCondo = false) {
  const law = amendmentLaw(state, isCondo);
  return law ? `Under ${law.cite}, an amendment to the ${isCondo ? "condominium's" : "community's"} declaration ${law.says}. If the association believes a different law governs our community, please tell me which one.` : '';
}
