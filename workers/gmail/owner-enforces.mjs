/* 协会不管，业主自己能不能要求不守章程的邻居遵守（2026-12-23，r/HOA 1b4g6x6：佛州邻居没报批种了五十棵棕榈，董事会没动静）。
 * 56 个辖区逐个在法条库里读过，结论在 law-sweeps/owner-enforces.mjs；这里只收读到原句的：条文写明受影响的业主也可以自己起诉。
 * 信里只用来说明“这条规矩对每个业主都有分量”，后面总跟着“我更希望协会来处理”，不是威胁起诉。
 * 只许协会起诉、只许告协会或开发商、只讲律师费的不收；只对老式公寓有效、或没读到现行原文的州也不收，免得引错。 */
const harmed = 'lets an owner who is harmed when the governing documents are not followed bring an action, as well as the association';
/** @typedef {{ cite: string, url: string, says: string }} EnforceLaw */
const one = (/** @type {string} */ cite, /** @type {string} */ url, says = harmed) => ({ cite, url, says });
const both = (/** @type {string} */ cite, /** @type {string} */ url, says = harmed) => ({ condo: one(cite, url, says), hoa: one(cite, url, says) });
const condo = (/** @type {string} */ cite, /** @type {string} */ url, says = harmed) => ({ condo: one(cite, url, says) });
const anyOwner = 'lets an owner, as well as the association, bring an action to enforce the declaration or bylaws';

/** @type {Record<string, { condo?: EnforceLaw, hoa?: EnforceLaw }>} */
const STATES = {
  Alabama: condo('Ala. Code §35-8A-414', 'https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a'),
  Alaska: both('Alaska Stat. §34.08.670', 'https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08'),
  California: both('California Civil Code §5975(a)', 'https://www.hopb.co/california-davis-stirling-common-interest-development-act', 'says that, unless the declaration says otherwise, the covenants and restrictions may be enforced by any owner or by the association'),
  Connecticut: both('Conn. Gen. Stat. §47-278(a)', 'https://www.cga.ct.gov/current/pub/chap_828.htm', anyOwner),
  Delaware: both('25 Del. C. §81-417(a)', 'https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81'),
  'District of Columbia': condo('D.C. Code §42-1902.09(a)', 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19'),
  Florida: {
    condo: one('Fla. Stat. §718.303(1)', 'https://flsenate.gov/Laws/Statutes/2026/Chapter718/All', 'lets the association or a unit owner bring an action against a unit owner, tenant or other invitee who does not comply with the declaration and the association documents'),
    hoa: one('Fla. Stat. §720.305(1)', 'https://www.leg.state.fl.us/statutes/?App_mode=Display_Statute&URL=0700-0799/0720/0720.html', 'lets the association or any member bring an action against a member who does not comply with the governing documents'),
  },
  Georgia: {
    condo: one('O.C.G.A. §44-3-76', 'https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3'),
    hoa: one('O.C.G.A. §44-3-223', 'https://www.hopb.co/georgia-property-owners-association-act-title-44-chapter-3-article-6'),
  },
  Guam: condo('21 G.C.A. §45107', 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf'),
  Hawaii: condo('H.R.S. §514B-112', 'https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b'),
  Indiana: condo('Ind. Code §32-25-9-1(b)', 'https://iga.in.gov/ic/2026/Title_32/Article_25.pdf'),
  Kansas: condo('K.S.A. §58-3107', 'https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31'),
  Louisiana: condo('La. R.S. §9:1124.115', 'https://www.hopb.co/louisiana-condominium-act-title-9-section-1141', 'gives the declaration and bylaws the force of law between the individual unit owners, with damages and injunctions among the remedies'),
  Maine: condo('33 M.R.S. §1604-116', 'https://www.hopb.co/maine-condominium-act-title-33-chapter-31'),
  Michigan: condo('MCL §559.215(1)', 'https://www.legislature.mi.gov/documents/mcl/pdf/mcl-act-59-of-1978.pdf', 'lets a co-owner who is harmed when the master deed is not followed bring an action'),
  Minnesota: both('Minn. Stat. §515B.4-116(a)', 'https://www.revisor.mn.gov/statutes/2025/cite/515B/full'),
  Mississippi: condo('Miss. Code §89-9-17', 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9', 'says that, unless the declaration says otherwise, reasonable restrictions in it may be enforced by any owner of a condominium in the project'),
  Missouri: condo('Mo. Rev. Stat. §448.4-117', 'https://revisor.mo.gov/main/ViewChapter.aspx?chapter=448'),
  Montana: condo('MCA §70-23-506', 'https://mca.legmt.gov/bills/mca/title_0700/chapter_0230/part_0050/section_0060/0700-0230-0050-0060.html'),
  Nebraska: condo('Neb. Rev. Stat. §76-891.01', 'https://nebraskalegislature.gov/laws/laws-index/chap76-full.html'),
  Nevada: both('NRS §116.4117(2)', 'https://www.leg.state.nv.us/nrs/nrs-116.html', 'lets a units owner, as well as the association, bring an action against another units owner who does not comply with the governing documents, once the steps in NRS 38.310 have been met'),
  'New Hampshire': condo('RSA §356-B:15', 'https://graniterecord.org/laws/356-b'),
  'New Jersey': condo('N.J.S.A. §46:8B-16(b)', 'https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b', 'lets any other unit owner, as well as the association, bring an action when an owner does not follow the bylaws, the rules or the master deed'),
  'New Mexico': condo('NMSA §47-7D-17', 'https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d'),
  'New York': condo('Real Property Law §339-j', 'https://newyork.public.law/laws/n.y._real_property_law_section_339-j', 'lets a unit owner who is harmed when the bylaws or rules are not followed bring an action, as well as the board of managers'),
  'North Carolina': condo('N.C.G.S. §47C-4-117', 'https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/ByChapter/Chapter_47C.pdf'),
  'North Dakota': condo('N.D.C.C. §47-04.1-08', 'https://ndlegis.gov/cencode/t47c04-1.pdf'),
  Ohio: {
    condo: one('Ohio Rev. Code §5311.19(A)', 'https://codes.ohio.gov/ohio-revised-code/chapter-5311', 'lets the unit owners association or any unit owner bring an action when the declaration, bylaws or rules are violated'),
    hoa: one('Ohio Rev. Code §5312.13', 'https://codes.ohio.gov/ohio-revised-code/chapter-5312', 'lets the owners association or any owner bring an action when the recorded covenants, bylaws or rules are violated'),
  },
  Oklahoma: condo('60 O.S. §508', 'https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530'),
  Oregon: condo('ORS §100.545', 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html'),
  Pennsylvania: {
    condo: one('68 Pa.C.S. §3412', 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.034..HTM'),
    hoa: one('68 Pa.C.S. §5412', 'https://cdn.attorneygeneral.gov/wp-content/uploads/Uniform-Planned-Community-Act.pdf'),
  },
  'South Carolina': condo('S.C. Code §27-31-170', 'https://www.scstatehouse.gov/code/t27c031'),
  Tennessee: condo('Tenn. Code §66-27-211', 'https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5'),
  Utah: condo('Utah Code §57-8-8', 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf'),
  Vermont: both('27A V.S.A. §4-117(a)', 'https://legislature.vermont.gov/statutes/fullchapter/27A/004', anyOwner),
  Virginia: {
    condo: one('Va. Code §55.1-1915', 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/'),
    hoa: one('Va. Code §55.1-1828', 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/'),
  },
  // 华盛顿州 64.90 章默认只管 2018 年 7 月以后设立的小区，老的独栋小区不一定归它管，所以只写公寓。
  Washington: condo('RCW §64.34.455', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true'),
  'West Virginia': both('W. Va. Code §36B-4-117', 'https://code.wvlegislature.gov/36B-4-117/'),
};
export const ENFORCE_STATES = Object.keys(STATES);
/** 该州、该类小区读到的那一条；没有就是 null。 */
export const enforceLaw = (/** @type {string} */ state, isCondo = false) => (Object.hasOwn(STATES, state) ? STATES[state][isCondo ? 'condo' : 'hoa'] ?? null : null);
// 很多州的这一章只管某年以后设立、或选择加入的小区，信里认不出是哪一种，所以写成“它管的小区里”。这两州全州的都归它管。
const EVERY_COMMUNITY = ['California', 'Florida'];
/** 给董事会那封信里的一段；没读到就是空。 */
export function ownerEnforcesLine(/** @type {string} */ state, isCondo = false) {
  const law = enforceLaw(state, isCondo);
  if (!law) return '';
  const start = EVERY_COMMUNITY.includes(state) ? law.cite : `In the communities it covers, ${law.cite}`;
  return `${start} ${law.says}. I would rather the association handle it.`;
}
