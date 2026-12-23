/* 董事会答复业主查账请求：各州规则（2026-12-23）。注释不用 // 开头：// 会收给网站 AI 读，这些没给 jimmy 看过。
每一条都读过条文（来源网址在 url）。一州两部法的分 hoa 和 condo；只有一条的两类共用。
hold 只列条文点名可以（must：必须）不给的几类；条文没点名的不写，信里也就不会替董事会编拒绝理由。
n、unit：法定天数，b 是工作日，c 是日历日。kind：answer 从收到起算、到期前要答复；notice 业主提前这么多天通知就能来看。
some：天数只管其中几样记录。没有 n 就是条文只说"合理"，不当成法定期限写。
purpose：never 不许问理由；state 要写明理由；tier 只有账目、董事会记录和名册要写明理由；proper 目的要正当，没要求写出来；没写就是条文没提。
photo：law 条文明写可以拍照；copy 条文说抄录包括用拍照的方式。cap 是每页最高价（美元）。 */

const SIX = 'counsel lawsuit deal closed staff others';
const COST = 'no more than the estimated cost of the labor and materials to make them';

/** 照示范非营利法写的州：提前五个工作日通知；协会注册成非营利公司时才适用。 */
const np = (cite, url, more = {}) => ({ cite, url, np: true, n: 5, unit: 'b', kind: 'notice', purpose: 'tier', photo: 'copy', fee: COST, ...more });
/** 只说"合理地开放"或"方便的钟点"，没有天数，也没有可以不给的清单。 */
const open = (cite, url, more = {}) => ({ cite, url, ...more });
const VOUCHERS = 'The law names the book of receipts and expenses and the vouchers behind it, open at convenient hours on working days.';
const FEES = 'If a court has to order it, the association can have to pay the owner\'s costs and attorney fees unless it had a good-faith reason to doubt the right.';

export const REPLY_LAW = {
  Alabama: {
    hoa: open('Ala. Code §10A-3-2.32', 'https://law.justia.com/codes/alabama/title-10a/chapter-3/', { np: true, purpose: 'proper' }),
    condo: open('Ala. Code §35-8A-318', 'https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a', { place: 'The law says the records are kept in the county where the condominium is.', fee: 'a reasonable fee' }),
  },
  Alaska: { hoa: open('Alaska Stat. §34.08.490', 'https://www.akleg.gov/basis/statutes.asp') },
  Arizona: {
    hoa: { cite: 'A.R.S. §33-1805', url: 'https://www.azleg.gov/ars/33/01805.htm', n: 10, unit: 'b', kind: 'answer', fee: 'no more than 15 cents a page, and nothing for looking', cap: 0.15, hold: 'counsel lawsuit closed staff others' },
    condo: { cite: 'A.R.S. §33-1258', url: 'https://www.azleg.gov/ars/33/01258.htm', n: 10, unit: 'b', kind: 'answer', fee: 'no more than 15 cents a page, and nothing for looking', cap: 0.15, hold: 'counsel lawsuit closed staff others' },
  },
  Arkansas: {
    hoa: open('Ark. Code §4-28-218', 'https://www.hopb.co/arkansas-nonprofit-corporation-act-of-1993-title-4-chapter-33', { np: true, purpose: 'proper' }),
    condo: open('Ark. Code §18-13-110', 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13', { more: VOUCHERS }),
  },
  California: {
    hoa: {
      cite: 'Civil Code §§5200–5240', url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act', n: 10, unit: 'b', kind: 'answer', some: true,
      time: 'California gives 10 business days for records of the current fiscal year and 30 calendar days for the two years before it.',
      place: 'Offer the association\'s office in the development, or a place you both agree on. If neither works, send copies.',
      fee: 'the direct and actual cost of copying and mailing, which you tell the owner and the owner accepts before you copy. Blacking out invoices, bank statements and similar records costs up to $10 an hour and $200 a request, agreed first',
      hold: 'counsel lawsuit closed staff others',
      more: 'If the owner asks why something is held back, the law wants a written answer that names the legal basis (§5215(d)). Pay to staff and vendors is not private: show it by job title. Signed contracts are open.',
      late: 'A court can award up to $500 for each written request denied, plus costs and attorney fees (§5235).',
    },
  },
  Colorado: {
    hoa: {
      cite: 'C.R.S. §38-33.3-317', url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3', n: 10, unit: 'c', kind: 'notice', purpose: 'never',
      fee: 'a reasonable charge, which you may collect first, and no more than the estimated cost', hold: 'counsel deal closed staff others', must: 'staff',
      late: 'After a certified-mail request, records not available within 30 calendar days can cost $50 a day from the eleventh business day, up to $500 or the owner\'s actual damages.',
    },
  },
  Connecticut: {
    hoa: {
      cite: 'Conn. Gen. Stat. §47-260', url: 'https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828', n: 5, unit: 'b', kind: 'answer',
      time: 'Connecticut gives the association 5 business days to offer two dates for looking at the records.', dates: 2, fee: 'a reasonable fee for copies and for supervising the visit', hold: SIX, must: 'staff',
    },
  },
  Delaware: { hoa: { cite: '25 Del. C. §81-318', url: 'https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81', n: 5, unit: 'c', kind: 'notice', purpose: 'state', fee: 'the actual cost of materials and labor, which you may collect first', hold: SIX } },
  'District of Columbia': { hoa: { cite: 'D.C. Code §42-1903.14', url: 'https://code.dccouncil.gov/us/dc/council/code/sections/42-1903.14', only: 'condo', purpose: 'proper', place: 'The law wants a place in the District or within 50 miles, at reasonable hours on business days.', fee: 'the actual cost of materials and labor, which you may collect first', hold: SIX } },
  Florida: {
    hoa: {
      cite: 'Fla. Stat. §720.303', url: 'https://www.flsenate.gov/Laws/Statutes/2025/0720.303', n: 10, unit: 'b', kind: 'answer', purpose: 'never', photo: 'law', place: 'The place must be within 45 miles of the community or in the same county. You may also open the records on a screen.',
      fee: 'no more than 25 cents a page. Staff time, up to $20 an hour, counts only when the work takes over half an hour and over 25 pages', cap: 0.25, hold: 'counsel staff',
      late: 'An owner refused on purpose can claim $50 a day for up to 10 days, from the eleventh business day.',
    },
    condo: {
      cite: 'Fla. Stat. §718.111(12)', url: 'https://www.flsenate.gov/Laws/Statutes/2025/0718.111', n: 10, unit: 'b', kind: 'answer', purpose: 'never', photo: 'law', place: 'The place must be within 45 miles of the condominium or in the same county. You may also open the records on a screen or point to your website.',
      hold: 'counsel staff', checklist: true, more: 'The law wants a checklist of what you made available and what you did not, given with the records and kept for 7 years. This letter is written as that list.',
      late: 'An owner refused on purpose can claim $50 a day for up to 10 days, from the eleventh working day.',
    },
  },
  Georgia: { hoa: np('O.C.G.A. §14-3-1602', 'https://law.justia.com/codes/georgia/title-14/chapter-3/article-16/', { late: FEES }) },
  Hawaii: {
    hoa: {
      cite: 'HRS §421J-7', url: 'https://www.hopb.co/hawaii-planned-community-associations-title-23-chapter-421j', n: 60, unit: 'c', kind: 'answer', some: true,
      time: 'Hawaii opens the financial records, contracts and invoices at reasonable hours. For any other record the board must say yes, or no with an explanation, within 60 calendar days.', purpose: 'affidavit', fee: 'the cost of copies', hold: 'counsel deal staff',
    },
    condo: {
      cite: 'HRS §514B-154', url: 'https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b', n: 15, unit: 'c', kind: 'answer', some: true,
      time: 'Hawaii gives 15 days to send approved board minutes that an owner asks to have sent. Financial records, contracts and invoices are open at convenient hours.', purpose: 'affidavit', fee: 'a reasonable fee for copying, postage and office costs. Your time counts only after eight hours in a year',
    },
  },
  Idaho: { hoa: np('Idaho Code §30-30-1102', 'https://legislature.idaho.gov/statutesrules/idstat/Title30/T30CH30/', { n: 15, hold: 'counsel staff' }) },
  Illinois: {
    hoa: { cite: '765 ILCS 160/1-30', url: 'https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160', n: 30, unit: 'c', kind: 'answer', place: 'The law says convenient hours on weekdays.', fee: 'a reasonable fee for finding and copying them', late: 'No answer within 30 days counts as a refusal.' },
    condo: { cite: '765 ILCS 605/19', url: 'https://www.hopb.co/illinois-condominium-property-act-765-ilcs-605', n: 10, unit: 'b', kind: 'answer', place: 'The law says at the association\'s principal office.', fee: 'the actual cost of finding and copying them', hold: 'lawsuit staff others', late: 'No answer within 10 business days counts as a refusal, and an owner who wins in court can recover attorney fees.' },
  },
  Indiana: {
    hoa: open('Ind. Code §32-25.5-3-3', 'https://law.justia.com/codes/indiana/title-32/article-25-5/chapter-3/', { purpose: 'never', fee: 'nothing: the law allows no charge for copying', cap: 0, hold: 'counsel lawsuit deal others', more: 'The law does not reach records from more than two years before the request. Say so if some are older, or just give them.' }),
    condo: open('Ind. Code §32-25-8-8', 'https://www.hopb.co/indiana-condominium-act-title-32-article-25', { more: 'The law names the records of receipts and expenses and the vouchers behind them, open at convenient hours on weekdays.' }),
  },
  Iowa: {
    hoa: np('Iowa Code §504.1602', 'https://www.legis.iowa.gov/docs/code/504.1602.pdf', { n: 10, time: 'Iowa gives 5 business days for the governing documents and owner minutes, and 10 for accounting records and board minutes.', late: FEES }),
    condo: { cite: 'Iowa Code §499C.2', url: 'https://www.hopb.co/iowa-unit-owners-associations-access-to-records-title-xii-chapter-499c', n: 10, unit: 'b', kind: 'answer', fee: 'no more than the estimated cost of making them' },
  },
  Kansas: { hoa: { cite: 'K.S.A. §58-4616', url: 'https://www.hopb.co/kansas-uniform-common-interest-owners-bill-of-rights-act-chapter-58-article-46', n: 10, unit: 'c', kind: 'notice', fee: 'a reasonable fee for copies and for supervising the visit', hold: SIX, late: 'An owner who sues over it can be awarded attorney fees and costs.' } },
  Kentucky: {
    hoa: open('KRS §381.795', 'https://www.hopb.co/kentucky-planned-community-act', { fee: 'the reasonable copy fee your own rules set', hold: 'counsel deal staff others', more: 'Your declaration, bylaws or rules can set the time, the place and the fee, so follow them if they do.' }),
    condo: open('KRS §381.9197', 'https://www.hopb.co/kentucky-condominium-act'),
  },
  Louisiana: {
    hoa: open('La. R.S. §9:1141.36', 'https://legis.la.gov/legis/Law.aspx?d=1387874', { place: 'The law says business hours, or a time and place that suits you both.', fee: 'a reasonable fee for copies and for supervising the visit', hold: SIX }),
    condo: open('La. R.S. §9:1123.108', 'https://www.hopb.co/louisiana-condominium-act-title-9-section-1141'),
  },
  Maine: { hoa: { cite: '33 M.R.S. §1603-118', url: 'https://www.hopb.co/maine-condominium-act-title-33-chapter-31', only: 'condo', n: 10, unit: 'c', kind: 'notice', fee: 'a reasonable fee for copies and for supervising the visit', hold: SIX } },
  Maryland: {
    hoa: { cite: 'Md. Code, Real Prop. §11B-112', url: 'https://mgaleg.maryland.gov/2026RS/Statute_Web/grp/11B-112.pdf', n: 21, unit: 'c', kind: 'answer', some: true, time: 'Maryland gives 21 days to send financial statements or minutes from the last three years, and 45 days for older ones. Other records are open in business hours after reasonable notice.', fee: 'a reasonable charge, within the limit Maryland sets for court copies. Reading financial statements in person, or getting them by email, is free', hold: 'counsel deal closed staff', more: 'Pay and bonuses are not private under this law. The rest of a personnel file is.' },
    condo: { cite: 'Md. Code, Real Prop. §11-116', url: 'https://mgaleg.maryland.gov/2026RS/Statute_Web/grp/11-116.pdf', n: 21, unit: 'c', kind: 'answer', some: true, time: 'Maryland gives 21 days to send financial statements or minutes from the last three years, and 45 days for older ones. Other records are open in business hours after reasonable notice.', fee: 'a reasonable charge, within the limit Maryland sets for court copies. Reading financial statements in person, or getting them by email, is free', hold: 'counsel deal closed staff', more: 'Pay and bonuses are not private under this law. The rest of a personnel file is.' },
  },
  Massachusetts: { hoa: open('G.L. c. 183A, §10(c)', 'https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter183A/Section10', { only: 'condo', place: 'The law says regular business hours.', fee: 'the cost of the copies' }) },
  Michigan: {
    hoa: { cite: 'MCL §450.2487', url: 'https://www.legislature.mi.gov/documents/mcl/pdf/mcl-450-2487.pdf', np: true, n: 5, unit: 'b', kind: 'answer', purpose: 'state', late: FEES },
    condo: open('MCL §559.157', 'https://www.hopb.co/michigan-condominium-act-59-of-1978', { place: 'The law says convenient times.' }),
  },
  Minnesota: { hoa: open('Minn. Stat. §515B.3-118', 'https://www.hopb.co/minnesota-common-interest-ownership-act-chapter-515b', { fee: 'the actual cost with staff time, or up to 25 cents a page for 100 pages or fewer', cap: 0.25, hold: 'closed' }) },
  Mississippi: { hoa: np('Miss. Code §79-11-285', 'https://www.hopb.co/mississippi-nonprofit-corporation-act-title-79-chapter-11', { late: FEES }) },
  Missouri: {
    hoa: { cite: 'Mo. Rev. Stat. §355.821', url: 'https://revisor.mo.gov/main/OneSection.aspx?section=355.821', np: true, n: 5, unit: 'b', kind: 'notice', purpose: 'tier' },
    condo: open('Mo. Rev. Stat. §448.3-118', 'https://revisor.mo.gov/main/OneSection.aspx?section=448.3-118'),
  },
  Montana: { hoa: np('MCA §35-2-907', 'https://law.justia.com/codes/montana/title-35/chapter-2/part-9/') },
  Nebraska: {
    hoa: np('Neb. Rev. Stat. §21-19,166', 'https://nebraskalegislature.gov/laws/statutes.php?statute=21-19,166'),
    condo: open('Neb. Rev. Stat. §76-876', 'https://www.hopb.co/nebraska-condominium-act-chapter-76'),
  },
  Nevada: {
    hoa: {
      cite: 'NRS §116.31175', url: 'https://www.leg.state.nv.us/nrs/nrs-116.html', n: 21, unit: 'c', kind: 'answer', some: true,
      time: 'Nevada gives 21 days to send copies of the financial statement, the budget or the reserve study. Other records are open during your working hours.', photo: 'copy', place: 'The place is the association\'s office, or another business location within 60 miles.',
      fee: 'nothing for the financial statement, budget and reserve study in electronic form; on paper, up to 25 cents a page for the first 10 pages and 10 cents after that', cap: 0.25, hold: 'staff others', drafts: true,
      more: 'Hours worked, salaries and benefits of employees are open. Drafts not yet on a board agenda are not. You may charge up to $25 an hour for a review in person.', late: 'Late copies of the financial statement, budget or reserve study cost $25 a day.',
    },
  },
  'New Hampshire': { hoa: { cite: 'RSA §356-B:37-e', url: 'https://gc.nh.gov/rsa/html/XXXI/356-B/356-B-37-e.htm', only: 'condo', n: 15, unit: 'c', kind: 'answer', some: true, time: 'New Hampshire gives 15 days for financial information such as contracts, loans, debts and account balances.', fee: 'nothing for the last three fiscal years', hold: 'others', more: 'Employee names and salaries are open under this law.' } },
  'New Jersey': {
    hoa: { cite: 'N.J.S.A. §15A:5-24', url: 'https://www.hopb.co/new-jersey', np: true, n: 5, unit: 'c', kind: 'notice', purpose: 'proper', more: 'This law names the member minutes and the member list, for a member of at least six months. Your bylaws may open more.' },
    condo: open('N.J.S.A. §46:8B-14(g)', 'https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b', { more: 'The law names the accounting records, open at reasonable times.' }),
  },
  'New Mexico': {
    hoa: { cite: 'NMSA §47-16-5', url: 'https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16', n: 10, unit: 'b', kind: 'answer', fee: 'no more than 10 cents a page, and nothing for looking', cap: 0.1, late: 'An owner refused can claim $50 a day from the eleventh business day, or actual damages for a willful refusal.' },
    condo: open('NMSA §47-7C-18', 'https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d'),
  },
  'New York': {
    hoa: { cite: 'N-PCL §621', url: 'https://www.nysenate.gov/legislation/laws/NPC/621', np: true, n: 5, unit: 'c', kind: 'notice', some: true, time: 'New York gives a member of six months or more the member minutes and list on 5 days\' written demand. Homeowners association members may also review invoices, ledgers, bank accounts and contracts on request.' },
    condo: open('N.Y. Real Prop. Law §339-w', 'https://www.nysenate.gov/legislation/laws/RPP/339-W', { more: 'The law names the records of receipts and expenses and the vouchers behind them, open at convenient hours on weekdays.' }),
  },
  'North Carolina': {
    hoa: np('N.C.G.S. §47F-3-118', 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_47F/GS_47F-3-118.html', { some: true, np: false, photo: undefined, fee: undefined, time: 'North Carolina says the records are reasonably available. Its nonprofit law lets a member look on 5 business days\' notice.', late: FEES }),
    condo: np('N.C.G.S. §47C-3-118', 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_47C/GS_47C-3-118.html', { some: true, np: false, photo: undefined, fee: undefined, time: 'North Carolina says the records are reasonably available. Its nonprofit law lets a member look on 5 business days\' notice.', late: FEES }),
  },
  'North Dakota': { hoa: open('N.D.C.C. §10-33-80', 'https://ndlegis.gov/cencode/t10c33.pdf', { np: true, purpose: 'proper', fee: 'a reasonable fee', late: 'A member refused without good reason can sue for damages, costs and attorney fees.' }) },
  Ohio: {
    hoa: open('Ohio Rev. Code §5312.07', 'https://codes.ohio.gov/ohio-revised-code/section-5312.07', { fee: 'the reasonable copy fee your own rules set', hold: 'counsel deal staff others', more: 'Your declaration, bylaws or rules can set the time, the place and the fee, so follow them if they do. The law does not reach records older than five years.' }),
    condo: open('Ohio Rev. Code §5311.091', 'https://codes.ohio.gov/ohio-revised-code/section-5311.091', { fee: 'the reasonable copy fee your own rules set', hold: 'counsel deal staff others', more: 'Your declaration, bylaws or rules can set the time, the place and the fee, so follow them if they do. The law does not reach records older than five years.' }),
  },
  Oklahoma: {
    hoa: open('Okla. Stat. tit. 18, §1065', 'https://oksenate.gov/sites/default/files/2019-12/os18.pdf', { np: true, purpose: 'state', place: 'The law says the usual business hours.' }),
    condo: open('Okla. Stat. tit. 60, §521', 'https://oksenate.gov/sites/default/files/2022-05/os60.pdf', { more: VOUCHERS }),
  },
  Oregon: {
    hoa: { cite: 'ORS §94.670', url: 'https://oregon.public.law/statutes/ors_94.670', n: 10, unit: 'b', kind: 'answer', some: true, time: 'Oregon gives 10 business days for the declaration, bylaws, rules, latest financial statement, budget, reserve study and design standards. The rest must be reasonably available.', purpose: 'proper', fee: 'the reasonable fee your board has adopted, which can include staff cost', hold: 'counsel deal closed staff others' },
    condo: { cite: 'ORS §100.480', url: 'https://oregon.public.law/statutes/ors_100.480', n: 10, unit: 'b', kind: 'answer', some: true, time: 'Oregon gives 10 business days for the declaration, bylaws, rules, latest financial statement, budget, reserve study and design standards. The rest must be reasonably available.', purpose: 'proper', fee: 'the reasonable fee your board has adopted, which can include staff cost', hold: 'counsel deal closed staff others' },
  },
  Pennsylvania: {
    hoa: { cite: '68 Pa.C.S. §5316', url: 'https://www.legis.state.pa.us/cfdocs/legis/LI/consCheck.cfm?txtType=HTM&ttl=68&div=0&chpt=53', n: 30, unit: 'c', kind: 'answer', some: true, time: 'Pennsylvania says all records are reasonably available to any owner. It gives 30 days for a copy of the annual financial statement in communities of more than 12 homes.', fee: 'no more than the cost of making them', late: 'An owner can complain to the Attorney General\'s Bureau of Consumer Protection.' },
    condo: { cite: '68 Pa.C.S. §3316', url: 'https://www.legis.state.pa.us/cfdocs/legis/LI/consCheck.cfm?txtType=HTM&ttl=68&div=0&chpt=33', n: 30, unit: 'c', kind: 'answer', some: true, time: 'Pennsylvania says all records are reasonably available to any owner. It gives 30 days for a copy of the annual financial statement in condominiums of more than 12 units.', fee: 'no more than the cost of making them', late: 'An owner can complain to the Attorney General\'s Bureau of Consumer Protection.' },
  },
  'Rhode Island': { hoa: { cite: 'R.I. Gen. Laws §34-36.1-3.18', url: 'https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-36.1-3.18.htm', only: 'condo', n: 30, unit: 'c', kind: 'answer' } },
  'South Carolina': {
    hoa: np('S.C. Code §33-31-1602', 'https://www.scstatehouse.gov/code/t33c031.php'),
    condo: open('S.C. Code §27-31-180', 'https://www.scstatehouse.gov/code/t27c031.php', { more: VOUCHERS }),
  },
  'South Dakota': { hoa: open('SDCL §47-24-2', 'https://sdlegislature.gov/api/Statutes/47-24-2.html', { np: true, purpose: 'proper' }) },
  Tennessee: {
    hoa: np('Tenn. Code §48-66-102', 'https://www.hopb.co/tennessee-nonprofit-corporation-act-title-48', { late: FEES }),
    condo: open('Tenn. Code §66-27-417', 'https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5'),
  },
  Texas: {
    hoa: { cite: 'Tex. Prop. Code §209.005', url: 'https://statutes.capitol.texas.gov/Docs/PR/htm/PR.209.htm', n: 10, unit: 'b', kind: 'answer', time: 'Texas gives 10 business days to offer dates or send copies after a request by certified mail. If you need longer, write to the owner within that time with a date no more than 15 business days later.', place: 'The law says a time you both agree on, in normal business hours.', fee: 'only what your recorded copying policy sets. Without a recorded policy you cannot charge', hold: 'counsel staff others', late: 'A justice court can order the release and award the owner court costs and attorney fees.' },
    condo: { cite: 'Tex. Prop. Code §82.1141', url: 'https://texas.public.law/statutes/tex._prop._code_section_82.1141', n: 10, unit: 'b', kind: 'answer', time: 'Texas gives 10 business days to offer dates or send copies after a request by certified mail. If you need longer, write to the owner within that time with a date no more than 15 business days later.', place: 'The law says a time you both agree on, in normal business hours.', fee: 'only what your recorded copying policy sets', hold: 'counsel staff others', late: 'A justice court can order the release and award the owner court costs and attorney fees.' },
  },
  Utah: {
    hoa: { cite: 'Utah Code §57-8a-227', url: 'https://le.utah.gov/xcode/Title57/Chapter8A/57-8a-S227.html', n: 10, unit: 'b', kind: 'answer', photo: 'law', place: 'If the owner brings a camera or scanner, the law wants you to give enough space, light and power.', fee: 'what an outside copier charged you, or up to 10 cents a page plus $20 an hour. Sending files by email is free', cap: 0.1, hold: 'counsel', late: 'Missing the date can cost $25 a day for the governing documents, latest minutes, budget and financial statement, plus the owner\'s attorney fees.' },
    condo: { cite: 'Utah Code §57-8-17', url: 'https://le.utah.gov/xcode/Title57/Chapter8/57-8-S17.html', n: 10, unit: 'b', kind: 'answer', photo: 'law', place: 'If the owner brings a camera or scanner, the law wants you to give enough space, light and power.', fee: 'what an outside copier charged you, or up to 10 cents a page plus $20 an hour. Sending files by email is free', cap: 0.1, hold: 'counsel', late: 'Missing the date can cost $25 a day for the governing documents, latest minutes, budget and financial statement, plus the owner\'s attorney fees.' },
  },
  Vermont: { hoa: { cite: '27A V.S.A. §3-118', url: 'https://legislature.vermont.gov/statutes/section/27A/003/00118', n: 5, unit: 'c', kind: 'notice', fee: 'a reasonable fee for copies and for supervising the visit', hold: SIX } },
  Virginia: {
    hoa: { cite: 'Va. Code §55.1-1815', url: 'https://law.lis.virginia.gov/vacode/title55.1/chapter18/section55.1-1815/', n: 5, unit: 'b', kind: 'notice', purpose: 'state', time: 'Virginia gives 5 business days after a written notice, or 10 if the community has no professional manager.', fee: 'only what your adopted cost schedule sets, and you give the owner that schedule at the time of the request', hold: SIX, late: 'If it goes to court, the side that wins can recover its attorney fees.' },
    condo: { cite: 'Va. Code §55.1-1945', url: 'https://law.lis.virginia.gov/vacode/title55.1/chapter19/section55.1-1945/', n: 5, unit: 'b', kind: 'notice', purpose: 'state', time: 'Virginia gives 5 business days after a written notice, or 10 if the community has no professional manager.', fee: 'only what your adopted cost schedule sets, and you give the owner that schedule at the time of the request', hold: SIX, late: 'If it goes to court, the side that wins can recover its attorney fees.' },
  },
  Washington: { hoa: { cite: 'RCW 64.90.495 or RCW 64.38.045', url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90.495', n: 10, unit: 'c', kind: 'notice', time: 'Washington\'s newer law gives 10 days, or up to 21 when the request is large or needs blacking out. The older one says reasonable business hours.', fee: 'a reasonable fee for copies and for supervising the visit. One owner list a year is free', hold: SIX, must: SIX } },
  'West Virginia': { hoa: open('W. Va. Code §36B-3-118', 'https://www.hopb.co/west-virginia-uniform-common-interest-ownership-act-chapter-36b') },
  Wisconsin: {
    hoa: np('Wis. Stat. §181.1602', 'https://docs.legis.wisconsin.gov/statutes/statutes/181/xvi/1602', { late: FEES }),
    condo: { cite: 'Wis. Stat. §703.20', url: 'https://docs.legis.wisconsin.gov/document/statutes/703.pdf', n: 10, unit: 'b', kind: 'notice', fee: 'no more than the estimated cost of making them, and never over $150', hold: 'counsel staff others', more: 'The law lets the owner pick the date with 10 business days\' notice, and covers records from the last six years.' },
  },
  Wyoming: { hoa: np('Wyo. Stat. §17-19-1602', 'https://sos.wyo.gov/Forms/WyoBiz/NPCA.pdf', { hold: 'staff others' }) },
  'Puerto Rico': { hoa: open('Ley 129-2020, art. 56', 'https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/129-2020.pdf', { only: 'condo', more: 'The law opens the books and the receipts behind them on the business days and hours announced to the community.' }) },
  Guam: { hoa: open('21 GCA §45121', 'https://www.territorialreview.org/statute/21-gca-45121', { only: 'condo', more: 'The law names the records of receipts and expenses and the vouchers behind them, open at convenient hours on weekdays.' }) },
  'U.S. Virgin Islands': { hoa: open('28 V.I.C. §919', 'https://usvipublicrecords.com/law/code/title-28', { only: 'condo', more: 'The law names the records of receipts and expenses and the vouchers behind them, open on reasonable notice at convenient weekday hours.' }) },
  'Northern Mariana Islands': { hoa: open('2 CMC §6316', 'https://cnmilaw.gov/docs/cmc_section/T2/6316.pdf', { only: 'condo' }) },
  'American Samoa': { hoa: { none: true, url: 'https://policyrisk.com/states/american-samoa/statutes' } },
};
for (const s of Object.values(REPLY_LAW)) for (const r of Object.values(s)) r.hold = (r.hold || '').split(' ').filter(Boolean);

/** 这个小区归哪条。only：只读到公寓法的州，普通小区没有条文可引。 */
export function replyRule(state, condo = false) {
  const s = REPLY_LAW[state] ?? REPLY_LAW['American Samoa'];
  const r = condo && s.condo ? s.condo : s.hoa;
  return r.none || (r.only === 'condo' && !condo) ? { hold: [], url: r.url } : r;
}
/** 选不选"公寓"会换一条法的州，页面才问。 */
export const condoMatters = (state) => !!REPLY_LAW[state] && (!!REPLY_LAW[state].condo || REPLY_LAW[state].hoa.only === 'condo');
