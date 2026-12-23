// 谁有权进邻居那套房查漏水、修漏水（2026-12-23，r/HOA 1lvmwoz：隔壁淋浴管漏进我家的墙，隔壁业主的物业经理不回话，协会说不管）。
// 起因：信里原来只会“请”邻居让水管工看一眼。很多州的公寓法其实写明：每户业主有义务让协会和“其他业主”以及他们的工人进出，
// 只要是维修公用部分或各自单元合理需要的。这就不是求人，是对方本来就欠的。56 个辖区逐个查过，结论在 law-sweeps.mjs。
//   owners：条文写明业主之间也要互相让路，给邻居的信和给董事会的信都引。
//   association：条文只给协会进门权，只在给董事会的信里引。
//   common：条文写明公用部分由协会维修（章程可以另写），墙里的托梁、隔墙坏了时在给董事会的信里引。
// 边界照条文写：进门只为维修，不等于可以自己动手拆邻居的管子，也不决定谁出钱；多数是公寓法，独栋小区未必归它管，所以一律写“如果我们这里归它管”。
// 俄亥俄 5312.08(B) 只为“协会履行职责”让其他业主进出，不收进 owners；佐治亚的限用公用部分归业主，common 仍按条文的公用部分写。
// 佛州等只有协会进门权的州，给邻居的信不引，免得说成邻居欠我的。

/** @typedef {{ cite: string, url: string, owners?: boolean, common?: string }} AccessRule */

const own = (/** @type {string} */ cite, /** @type {string} */ url, /** @type {string | null} */ common = cite) => /** @type {AccessRule} */ ({ cite, url, owners: true, ...(common ? { common } : {}) });
const assoc = (/** @type {string} */ cite, /** @type {string} */ url, /** @type {string} */ common = '') => /** @type {AccessRule} */ ({ cite, url, ...(common ? { common } : {}) });

/** @type {Record<string, AccessRule>} */
const RULES = {
  'Alabama': own('Ala. Code §35-8A-307', 'https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a'),
  'Alaska': own('AS §34.08.380', 'https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08'),
  'Arizona': own('A.R.S. §33-1247', 'https://www.hopb.co/arizona-condominium-act-33-1201'),
  'Colorado': own('C.R.S. §38-33.3-307', 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3'),
  'Connecticut': own('Conn. Gen. Stat. §47-249', 'https://www.cga.ct.gov/current/pub/chap_828.htm'),
  'Delaware': own('25 Del. C. §81-307', 'https://delcode.delaware.gov/title25/c081/sc03/'),
  'District of Columbia': own('D.C. Code §42-1903.07(a)', 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19'),
  'Florida': assoc('Fla. Stat. §718.111(5)(a)', 'https://www.flsenate.gov/Laws/Statutes/2024/718.111', 'Fla. Stat. §718.113(1)'),
  'Georgia': own('O.C.G.A. §44-3-105', 'https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3'),
  'Guam': assoc('21 GCA §45106(f)', 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf'),
  // 夏威夷写的是协会负责“物业的运营”，没有直说公用部分的维修。
  'Hawaii': own('HRS §514B-137', 'https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b', null),
  'Illinois': assoc('765 ILCS 605/18.4(j)', 'https://www.hopb.co/illinois-condominium-property-act-765-ilcs-605'),
  'Indiana': assoc('Ind. Code §32-25-4-3(h)', 'https://iga.in.gov/ic/2026/Title_32/Article_25.pdf'),
  'Kansas': assoc('K.S.A. §58-3106(f)', 'https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31'),
  'Kentucky': own('KRS §381.9175(1)', 'https://communityassociations.law/kentucky-condominium-act/', null),
  'Maine': own('33 M.R.S. §1603-107', 'https://www.hopb.co/maine-condominium-act-title-33-chapter-31'),
  'Maryland': assoc('Md. Code, Real Prop. §11-125(e)', 'https://www.hopb.co/maryland-condominium-act-title-11', 'Md. Code, Real Prop. §11-108.1'),
  'Massachusetts': assoc('G.L. c. 183A §4(2)', 'https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a'),
  'Minnesota': assoc('Minn. Stat. §515B.3-107(c)', 'https://www.revisor.mn.gov/statutes/cite/515B.3-107', 'Minn. Stat. §515B.3-107(a)'),
  'Missouri': own('RSMo §448.3-107', 'https://revisor.mo.gov/main/ViewChapter.aspx?chapter=448'),
  'Montana': assoc('MCA §70-23-504(2)', 'https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23'),
  'Nebraska': own('Neb. Rev. Stat. §76-865', 'https://nebraskalegislature.gov/laws/laws-index/chap76-full.html'),
  'Nevada': own('NRS §116.3107', 'https://www.leg.state.nv.us/NRS/NRS-116.html'),
  'New Hampshire': assoc('RSA §356-B:41', 'https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm'),
  'New Jersey': assoc('N.J.S.A. §46:8B-15(b)', 'https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b', 'N.J.S.A. §46:8B-14(a)'),
  'New Mexico': own('NMSA §47-7C-7', 'https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d'),
  'New York': assoc('Real Property Law §339-i(5)', 'https://newyork.public.law/laws/n.y._real_property_law_section_339-i'),
  'North Carolina': own('N.C.G.S. §47C-3-107', 'https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/ByChapter/Chapter_47C.pdf'),
  'Northern Mariana Islands': own('the condominium act, Public Law 3-86, §3-107', 'https://cnmilaw.gov/pdf/public_laws/03/pl03-86.pdf', null),
  'Oklahoma': assoc('60 O.S. §527', 'https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530'),
  'Oregon': assoc('ORS §100.540(4)', 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html', 'ORS §100.540(2)'),
  'Pennsylvania': own('68 Pa.C.S. §3307(a)', 'https://www.palegis.us/statutes/consolidated/view-statute&txtType=PDF&ttl=68&div=00.&chpt=033'),
  'Rhode Island': own('R.I. Gen. Laws §34-36.1-3.07(a)', 'https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.07.htm'),
  'South Carolina': assoc('S.C. Code §27-31-280', 'https://www.scstatehouse.gov/code/t27c031'),
  'Tennessee': own('Tenn. Code §66-27-407', 'https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5'),
  'Texas': own('Tex. Prop. Code §82.107(a)', 'https://texas.public.law/statutes/tex._prop._code_section_82.107', null),
  'U.S. Virgin Islands': assoc('28 V.I.C. §905(f)', 'https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33/905/'),
  'Utah': assoc('Utah Code §57-8-7(8)', 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf', 'Utah Code §57-8-7'),
  'Vermont': own('27A V.S.A. §3-107', 'https://legislature.vermont.gov/statutes/fullchapter/27A/003'),
  'Virginia': own('Va. Code §55.1-1955', 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/article3/'),
  'Washington': own('RCW §64.90.440 (RCW §64.34.328 for an older condominium)', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true'),
  'West Virginia': own('W. Va. Code §36B-3-107', 'https://code.wvlegislature.gov/email/36B-3/'),
  'Wisconsin': assoc('Wis. Stat. §703.32(4)', 'https://docs.legis.wisconsin.gov/statutes/statutes/703.pdf'),
};
// 加州没有写明进门权的条文，但公用部分由协会维修写得清楚，单列。
const COMMON_ONLY = { 'California': 'Cal. Civ. Code §4775(a)(1)' };

export const ACCESS_STATES = Object.keys(RULES);
/** @param {string} state */
export const accessRule = (state) => RULES[state] ?? null;

/** 给邻居：法律写明业主之间也要让路的州才有这一句。 @param {string} state */
export const neighborAccessLine = (state) => {
  const r = RULES[state];
  return r?.owners ? `If our building is covered by ${r.cite}, it says each unit owner gives the association and the other unit owners access through the unit when that is reasonably necessary for repairs. It does not decide who pays.` : '';
};
/** 给董事会：协会自己的进门权。 @param {string} state */
export const boardAccessLine = (state) => {
  const r = RULES[state];
  return r ? `If our building is covered by ${r.cite}, it gives the association access to a unit when that is necessary for repairs.` : '';
};
/** 给董事会：公用部分归协会修。 @param {string} state */
export const commonRepairLine = (state) => {
  const cite = RULES[state]?.common ?? COMMON_ONLY[/** @type {'California'} */ (state)];
  return cite ? `Unless the declaration says otherwise, ${cite} makes the association responsible for repairing the common area.` : '';
};
