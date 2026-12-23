// 会费逾期的滞纳金和利息上限（2026-12-23）。起因 r/HOA 15a6spy：父亲临终，会长按 10%、20%、10% 连加滞纳金，信里却只会说“请给我看依据”。
// 56 个辖区都查过，只写读到条文原句的；没有上限的州不出现在这里，信里就不引法条、也不要求退钱。
// 很多上限只写在公寓法里（阿拉巴马、哥伦比亚特区、夏威夷、缅因、密苏里、内布拉斯加、新泽西、新墨西哥、罗得岛、田纳西、威斯康星、阿肯色、波多黎各、北马里亚纳），独栋小区不引。
// 有些法只管某一年以后建的小区，或选择加入的小区，所以信里总留一句“不适用请书面说明”，不断言协会违法。
// 有权收但没有上限的（伊利诺伊、马萨诸塞、密歇根、得克萨斯、俄亥俄公寓法）不写：没有数字可比，写了也推不动。
// kind：cap 滞纳金和利息都有数字上限；late 只有滞纳金有数字上限；interest 只有利息有数字上限；lawful 利息不得超过法定最高利率，条文没给数字；terms 没有数字，但收之前要先满足条件。
// letter 是信里的整句（第一人称），fact 是页面上给业主看的要点。

const ASK = {
  cap: 'Compare every late charge and interest entry on my account with this limit. Take off or refund anything above it, or tell me in writing why the limit does not apply to our association.',
  late: 'Compare every late charge on my account with this limit. Take off or refund anything above it, or tell me in writing why the limit does not apply to our association.',
  interest: 'Compare the interest on my account with this limit. Take off or refund anything above it, or tell me in writing why the limit does not apply to our association.',
  lawful: 'Tell me the interest rate you used and when the association set it. Take off or refund any interest above the lawful rate.',
};

const rate = (cite, url, percent) => ({
  kind: 'interest', cite, url,
  letter: `Under ${cite}, interest on a past-due assessment may not be more than ${percent} percent a year.`,
  fact: `Interest on late dues: no more than ${percent}% a year (${cite}).`,
});
const lawful = (cite, url, limit) => ({
  kind: 'lawful', cite, url,
  letter: `Under ${cite}, interest on a past-due assessment may not be more than ${limit}.`,
  fact: `Interest on late dues: no more than ${limit} (${cite}).`,
});

const maryland = (cite, url, papers) => ({
  kind: 'late', cite, url,
  letter: `Under ${cite}, a late charge is allowed only if the ${papers} for it. It may not be more than $15 or one tenth of the overdue amount, whichever is greater. It may be charged only once for the same payment, and only after the payment is at least 15 days late.`,
  fact: `Late charge: only if the ${papers} for it, no more than $15 or 10% of the overdue amount (whichever is greater), once per payment, after 15 days (${cite}).`,
});
const northCarolina = (cite, url) => ({
  kind: 'late', cite, url,
  letter: `Under ${cite}, charges for late payment may not be more than $20 a month or 10 percent of the unpaid installment, whichever is greater.`,
  fact: `Late charge: no more than $20 a month or 10% of the unpaid installment, whichever is greater (${cite}).`,
});
const oregon = (cite, url) => ({
  kind: 'terms', cite, url,
  letter: `Under ${cite}, a charge for late payment must be based on a schedule in the declaration or bylaws, or on a resolution, that was delivered or mailed to the owners.`,
  ask: 'Send me that schedule or resolution and the date it was sent to owners. Take off or refund any late charge that does not follow it.',
  fact: `Late charge: only under a schedule or resolution that was sent to the owners (${cite}).`,
});
const utah = (cite, url, who) => ({
  kind: 'cap', cite, url,
  letter: `Under ${cite}, a late fee may not be more than 10 percent of the assessment or $50, whichever is greater, and interest may not be more than 1.5 percent a month. The association must first adopt a fee schedule by rule and give a copy to each ${who} owner.`,
  fact: `Late fee: no more than 10% of the assessment or $50, whichever is greater; interest no more than 1.5% a month; owners must get the fee schedule first (${cite}).`,
});
// 弗吉尼亚只写“不超过 §58.1-3915 的罚金”，那一条（县市税款逾期罚金）读到的是百分之五。声明书或规则可以另定。
const virginia = (cite, url) => ({
  kind: 'late', cite, url,
  letter: `Under ${cite}, unless the governing documents provide otherwise, a late fee may be charged only when an assessment is not paid within 60 days of its due date, and it may not be more than the penalty in Va. Code §58.1-3915, which is 5 percent.`,
  ask: 'Compare every late fee on my account with this limit. Take off or refund anything above it, or send me the page of the governing documents that sets a different fee.',
  fact: `Late fee: only after 60 days and no more than 5%, unless your documents say otherwise (${cite}).`,
});
const washington = (cite, url) => ({
  kind: 'late', cite, url,
  letter: `Under ${cite}, until the 15th day after the association gives me a proper notice of delinquency, it may charge only the actual cost of printing and mailing that notice, an administrative fee of no more than $10, and a single late fee of no more than $50 or 5 percent of the unpaid assessment, whichever is less.`,
  ask: 'Tell me the date of that notice and send me a copy. Take off or refund anything charged before the 15th day that is above this limit.',
  fact: `Until 15 days after a proper delinquency notice: one late fee of no more than $50 or 5% of what is unpaid, whichever is less, plus up to $10 and the mailing cost (${cite}).`,
});
const florida = (cite, url) => ({
  kind: 'late', cite, url,
  letter: `Under ${cite}, a late fee is allowed only if the declaration or bylaws provide for it, and it may not be more than $25 or 5 percent of the late installment, whichever is greater.`,
  ask: 'Send me the page of the declaration or bylaws that allows a late fee. Compare every late fee on my account with this limit, and take off or refund anything above it.',
  fact: `Late fee: only if the declaration or bylaws allow it, and no more than $25 or 5% of the late installment, whichever is greater (${cite}).`,
});
const georgia = (cite, url, papers, when = '') => ({
  kind: 'cap', cite, url,
  letter: `Under ${cite}, ${when}a late charge or interest may be added only if the ${papers} for it. The late charge may not be more than $10 or 10 percent of the overdue installment, whichever is greater, and the interest may not be more than 10 percent a year.`,
  fact: `Late charge: only if the ${papers} for it, no more than $10 or 10% of the overdue installment (whichever is greater); interest no more than 10% a year (${cite}).`,
});

const HOPB = 'https://www.hopb.co/';
/** 一条 = 两类小区同一条；{ hoa, condo } = 分开，缺哪类就是哪类没有读到上限。 */
const LIMITS = {
  Alabama: { condo: rate('Ala. Code §35-8A-315(b)', `${HOPB}alabama-uniform-condominium-act-of-1991-chapter-8a`, 18) },
  Alaska: rate('Alaska Stat. §34.08.460(b)', `${HOPB}alaska-uniform-common-interest-ownership-act-title-34-chapter-08`, 18),
  Arizona: {
    hoa: {
      kind: 'late', cite: 'Ariz. Rev. Stat. §33-1803(A)', url: `${HOPB}arizona-planned-communities-act-ars-section-33-1801`,
      letter: 'Under Ariz. Rev. Stat. §33-1803(A), a payment is late only when it is 15 or more days past due, and a late charge may not be more than $15 or 10 percent of the unpaid assessment, whichever is greater. It may be charged only after the association has given notice that the assessment is overdue. What I pay goes to the unpaid assessment first, then to interest.',
      fact: 'Late charge: no more than $15 or 10% of the unpaid assessment, whichever is greater, only after 15 days and a notice. Payments go to the assessment before interest (Ariz. Rev. Stat. §33-1803(A)).',
    },
    // 公寓这条没有数字上限，只要求先通知。
    condo: {
      kind: 'terms', cite: 'Ariz. Rev. Stat. §33-1242(A)(11)', url: `${HOPB}arizona-condominium-act-33-1201`,
      letter: 'Under Ariz. Rev. Stat. §33-1242(A)(11), a charge for late payment may be imposed only after the association has given notice that the assessment is overdue.',
      ask: 'Send me that notice for each late charge. Take off or refund any late charge that came before it.',
      fact: 'Late charge: only after a notice that the assessment is overdue (Ariz. Rev. Stat. §33-1242(A)(11)).',
    },
  },
  Arkansas: { condo: {
    kind: 'lawful', cite: 'Ark. Code §18-13-116(b)(4)', url: `${HOPB}arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13`,
    letter: 'Under Ark. Code §18-13-116(b)(4), interest on a past-due assessment must be at a lawful rate set by the association.',
    fact: 'Interest on late dues: only at a lawful rate set by the association (Ark. Code §18-13-116(b)(4)).',
  } },
  California: {
    kind: 'cap', cite: 'Civil Code §5650(b)', url: `${HOPB}california-davis-stirling-common-interest-development-act`,
    letter: 'Under Civil Code §5650(b), an assessment is delinquent only 15 days after it is due, a late charge may not be more than 10 percent of the delinquent assessment or $10, whichever is greater, and interest may not be more than 12 percent a year, starting 30 days after the due date. If the declaration sets a longer time or a lower amount, that applies.',
    fact: 'Late charge: no more than 10% or $10, whichever is greater, and only after 15 days. Interest: no more than 12% a year, starting after 30 days (§5650).',
  },
  Colorado: {
    kind: 'interest', cite: 'C.R.S. §38-33.3-209.5', url: `${HOPB}colorado-common-interest-ownership-act-article-33-3`,
    letter: 'Under C.R.S. §38-33.3-209.5, the association may not charge late fees on a daily basis, and interest on unpaid assessments, fines or fees may not be more than 8 percent a year.',
    ask: 'Compare the late fees and interest on my account with this. Take off or refund any daily late fee and any interest above that rate, or tell me in writing why this does not apply to our association.',
    fact: 'No daily late fees, and interest no more than 8% a year (C.R.S. §38-33.3-209.5).',
  },
  Connecticut: rate('Conn. Gen. Stat. §47-257(b)', `${HOPB}connecticut-common-interest-ownership-act-title-47-chapter-828`, 18),
  Delaware: lawful('25 Del. C. §81-315(b)', `${HOPB}delaware-uniform-common-interest-ownership-act-title-25-chapter-81`, 'the lawful rate'),
  'District of Columbia': {
    condo: {
      kind: 'interest', cite: 'D.C. Code §42-1903.12(e)', url: 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19',
      letter: 'Under D.C. Code §42-1903.12(e), unless the condominium instruments provide otherwise, an assessment becomes past due on the 15th day after it is payable, and interest on it is the lower of 10 percent a year or the maximum rate allowed on first mortgage loans in the District.',
      ask: 'Compare the interest on my account with this. Take off or refund anything above it, or send me the page of the condominium instruments that sets a different rate.',
      fact: 'Interest on late dues: no more than 10% a year and only from the 15th day, unless your documents say otherwise (D.C. Code §42-1903.12(e)).',
    },
  },
  Florida: {
    hoa: florida('Fla. Stat. §720.3085(3)(a)', 'https://www.flsenate.gov/Laws/Statutes/2025/Chapter720/All'),
    condo: florida('Fla. Stat. §718.116(3)', `${HOPB}florida-condominium-act-chapter-718`),
  },
  Georgia: {
    // 业主协会法只管选择加入的小区，所以加一句前提。
    hoa: georgia('O.C.G.A. §44-3-232(b)', `${HOPB}georgia-property-owners-association-act-title-44-chapter-3-article-6`, 'recorded instrument provides', 'which covers communities under the Georgia Property Owners\' Association Act, '),
    condo: georgia('O.C.G.A. §44-3-109(b)', `${HOPB}georgia-condominium-act-title-44-chapter-3-title-3`, 'condominium instruments provide'),
  },
  Hawaii: { condo: rate('Haw. Rev. Stat. §514B-144(b)', `${HOPB}hawaii-condominium-property-act-title-28-chapter-514b`, 18) },
  Kentucky: {
    hoa: {
      kind: 'lawful', cite: 'KRS §381.796(4)', url: `${HOPB}kentucky-planned-community-act`,
      letter: 'Under KRS §381.796(4), interest or a late fee on a past-due assessment is charged at the rate the board set, and that rate may not be more than the maximum allowed by law.',
      ask: 'Tell me the rate the board set, the date it was set, and how each late fee and interest entry was worked out from it. Take off or refund anything above the lawful maximum.',
      fact: 'Interest or a late fee must follow the rate the board set, and no more than the maximum allowed by law (KRS §381.796(4)).',
    },
    condo: rate('KRS §381.9191(2)', 'https://codes.findlaw.com/ky/title-xxxii-ownership-and-conveyance-of-property/ky-rev-st-sect-381-9191/', 18),
  },
  Louisiana: {
    // 9:1146(C)：利率按声明书，没写就按法定利率。
    hoa: {
      kind: 'terms', cite: 'La. R.S. §9:1146(C)', url: 'https://www.legis.la.gov/legis/Law.aspx?d=106639',
      letter: 'Under La. R.S. §9:1146(C), interest on unpaid association charges runs at the rate in the declaration, or at the legal interest rate if the declaration does not set one.',
      ask: 'Send me the page of the declaration that sets the rate. Take off or refund any interest above the rate that applies.',
      fact: 'Interest on late dues: the rate in the declaration, or the legal rate if it sets none (La. R.S. §9:1146(C)).',
    },
    condo: {
      kind: 'late', cite: 'La. R.S. §9:1123.102(11)', url: `${HOPB}louisiana-condominium-act-title-9-section-1141`,
      letter: 'Under La. R.S. §9:1123.102(11), there may be no late charge if the assessment is paid within 10 days of the due date, and a late charge may not be more than 30 percent of the monthly assessment.',
      fact: 'Late charge: none if you pay within 10 days of the due date, and no more than 30% of the monthly assessment (La. R.S. §9:1123.102(11)).',
    },
  },
  Maine: { condo: rate('33 M.R.S. §1603-115(b)', `${HOPB}maine-condominium-act-title-33-chapter-31`, 18) },
  Maryland: {
    hoa: maryland('Md. Code, Real Prop. §11B-112.1', `${HOPB}maryland-homeowners-association-act-title-11b`, 'declaration or bylaws provide'),
    condo: maryland('Md. Code, Real Prop. §11-110(e)', `${HOPB}maryland-condominium-act-title-11`, 'bylaws provide'),
  },
  // 2026 年第 82 章第 3 条，2027-01-01 生效，只管那天起的收费：之前寄的信不引，页面上写明从哪天起。
  Minnesota: {
    kind: 'cap', from: '2027-01-01', cite: 'Minn. Stat. §515B.3-102(a)(17) and (18)', url: 'https://www.revisor.mn.gov/statutes/cite/515B.3-102',
    letter: 'Under Minn. Stat. §515B.3-102(a)(17) and (18), from January 1, 2027, a late fee may not be more than $20 or 5 percent of the amount owed, whichever is greater, and interest may not be more than 8 percent.',
    ask: 'Compare every late fee and interest entry made on or after that date with this limit. Take off or refund anything above it, or tell me in writing why the limit does not apply to our association.',
    fact: 'From January 1, 2027: late fee no more than $20 or 5% of the amount owed, whichever is greater, and interest no more than 8% (Minn. Stat. §515B.3-102(a)).',
  },
  Missouri: { condo: rate('Mo. Rev. Stat. §448.3-115(2)', `${HOPB}missouri-uniform-condominium-act-title-xxix-section-448`, 18) },
  Nebraska: { condo: rate('Neb. Rev. Stat. §76-873(b)', `${HOPB}nebraska-condominium-act-chapter-76`, 18) },
  Nevada: {
    kind: 'interest', cite: 'NRS §116.3115(3)', url: 'https://www.leg.state.nv.us/NRS/NRS-116.html',
    letter: 'Under NRS §116.3115(3), an assessment bears interest once it is 60 days or more past due, at the prime rate at the largest bank in Nevada plus 2 percent.',
    ask: 'Compare the interest on my account with this. Take off or refund any interest charged earlier or at a higher rate, or tell me in writing why this does not apply to our association.',
    fact: 'Interest on late dues: from 60 days past due, at the prime rate plus 2% (NRS §116.3115(3)).',
  },
  'New Jersey': {
    condo: {
      kind: 'terms', cite: 'N.J.S.A. §46:8B-15', url: `${HOPB}new-jersey-condominium-act-chapter-46-8b`,
      letter: 'Under N.J.S.A. §46:8B-15, late fees may be collected only if the master deed or bylaws authorize them, and under §46:8B-17 interest may not be more than the legal rate.',
      ask: 'Send me the page of the master deed or bylaws that authorizes the late fees, and tell me the interest rate you used. Take off or refund any late fee that is not authorized and any interest above the legal rate.',
      fact: 'Late fees: only if the master deed or bylaws authorize them (N.J.S.A. §46:8B-15). Interest: no more than the legal rate (§46:8B-17).',
    },
  },
  'New Mexico': { condo: rate('NMSA §47-7C-15(B)', `${HOPB}new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d`, 18) },
  'North Carolina': {
    hoa: northCarolina('N.C. Gen. Stat. §47F-3-102(11)', `${HOPB}north-carolina-hoa-laws-planned-community-act-chapter-47f`),
    condo: northCarolina('N.C. Gen. Stat. §47C-3-102(11)', `${HOPB}north-carolina-hoa-laws-condominium-act-chapter-47c`),
  },
  'Northern Mariana Islands': { condo: rate('2 CMC §6314(b)', 'https://cnmilaw.gov/pdf/public_laws/03/pl03-86.pdf', 18) },
  Ohio: { hoa: lawful('Ohio Rev. Code §5312.10(B)', 'https://codes.ohio.gov/ohio-revised-code/chapter-5312', 'the maximum rate permitted by law') },
  Oregon: {
    hoa: oregon('ORS §94.630(1)(n)', 'https://www.oregonlegislature.gov/bills_laws/ors/ors094.html'),
    condo: oregon('ORS §100.405(4)(k)', 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html'),
  },
  Pennsylvania: {
    hoa: rate('68 Pa.C.S. §5314(b)', 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.053..HTM', 15),
    condo: rate('68 Pa.C.S. §3314(b)', 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.033..HTM', 15),
  },
  'Puerto Rico': {
    condo: {
      kind: 'cap', cite: 'Act 129-2020, Section 59', url: 'https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf',
      letter: 'Under Section 59 of the Puerto Rico Condominium Act (Act 129-2020), the penalty is 10 percent of the outstanding fees once an installment is 15 days late, and an additional 1 percent a month applies only after three or more consecutive installments are missed.',
      fact: 'Late penalty: 10% of the outstanding fees after 15 days, and 1% a month more only after three missed installments in a row (Act 129-2020, Section 59).',
    },
  },
  'Rhode Island': { condo: rate('R.I. Gen. Laws §34-36.1-3.15(b)', 'https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.15.htm', 21) },
  Tennessee: { condo: lawful('Tenn. Code §66-27-414(b)', `${HOPB}tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5`, 'the maximum effective annual rate determined by the state Department of Financial Institutions') },
  Utah: {
    hoa: utah('Utah Code §57-8a-201', 'https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf', 'lot'),
    condo: utah('Utah Code §57-8-8.1', 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf', 'unit'),
  },
  Vermont: lawful('27A V.S.A. §3-115(b)', 'https://legislature.vermont.gov/statutes/fullchapter/27A/003', 'the legal rate'),
  Virginia: {
    hoa: virginia('Va. Code §55.1-1824', 'https://law.lis.virginia.gov/vacode/title55.1/chapter18/section55.1-1824/'),
    condo: virginia('Va. Code §55.1-1964(H)', 'https://law.lis.virginia.gov/vacode/title55.1/chapter19/section55.1-1964/'),
  },
  Washington: {
    // 旧小区看 64.38 或 64.34，2018 年 7 月以后建的看 64.90，三部法这一段写法相同。
    hoa: washington('RCW §64.38.100 and §64.90.485', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.38&full=true'),
    condo: washington('RCW §64.34.364 and §64.90.485', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true'),
  },
  'West Virginia': rate('W. Va. Code §36B-3-115(b)', `${HOPB}west-virginia-uniform-common-interest-ownership-act-chapter-36b`, 18),
  Wisconsin: {
    condo: {
      kind: 'lawful', cite: 'Wis. Stat. §703.165(6)', url: 'https://docs.legis.wisconsin.gov/statutes/statutes/703/165',
      letter: 'Under Wis. Stat. §703.165(6), interest on an unpaid assessment may not be more than the highest rate permitted by law, as stated in the bylaws.',
      ask: 'Send me the page of the bylaws that states the rate, and tell me the rate you used. Take off or refund any interest above it.',
      fact: 'Interest on late dues: no more than the highest lawful rate, as stated in the bylaws (Wis. Stat. §703.165(6)).',
    },
  },
};

export const LATE_FEE_STATES = Object.keys(LIMITS);
/** 两类小区答案不同的州：页面要问是不是公寓。 */
export const LATE_FEE_SPLIT = LATE_FEE_STATES.filter((s) => !LIMITS[s].cite);

/** 这个州、这类小区的滞纳金或利息规定；没读到就是 null。 */
export function lateFeeRule(state, kind = 'hoa') {
  const v = Object.hasOwn(LIMITS, state) ? LIMITS[state] : null;
  return v?.cite ? v : v?.[kind === 'condo' ? 'condo' : 'hoa'] || null;
}

/** 信里那一段：法条一句，加要对方做的事。还没生效的不写。 */
export function lateFeeAsk(state, kind = 'hoa', today = new Date().toISOString().slice(0, 10)) {
  const r = lateFeeRule(state, kind);
  return !r || (r.from && today < r.from) ? '' : `${r.letter} ${r.ask || ASK[r.kind]}`;
}
