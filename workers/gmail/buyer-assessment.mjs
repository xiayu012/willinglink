// 刚买房就被摊派：这笔钱该谁担（2026-12-23）。起因 r/fuckHOA 14rifyv：买房一个月，协会要全体一次性还掉 160 万贷款，贷款和 2021 年那次摊派都在他买之前。
// 决定结果的只有两件事：过户时协会出的转售文件写没写这笔钱；这笔钱是过户前还是过户后通过的。先把这两件事要到，再说该谁担。
// 不假定谁故意：文件写了、或者过户后才提出来，多半就该现任业主担，信里就只问金额、期限和能不能分期。
//
// 56 个辖区的条文分三种，信里的要求跟着条文走，不多要：
//   certificate：买方对“超过证明书所列数额的未付摊派”不担责（统一公寓法 4-109 那一类）。
//   statement：买方拿到协会的欠费说明后，不担“卖方欠的、超过说明数额”的部分；只管过户前已经到期没付的，管不到过户后才到期的。
//   binding：协会的欠费说明对协会自己有约束力；同样只管出说明那天已经欠着的。
// 过户后才通过的摊派，这些条文都挡不住，信里不引。
// shows：法条要求转售文件写明的、和摊派或贷款有关的那一项（已批准或预计的大额开支等）；没读到就不写。
// 卖方：统一公寓法各州大多写明，协会给错信息卖方不担责，所以给卖方的信只问他当时知不知道、合同怎么约定，不指控。
// 有些法只管某年以后建的小区，所以每封信都留一句“不适用请书面说明”。
// 读过条文但没有这种保护的：阿肯色、密西西比、北达科他、南达科他、怀俄明、俄亥俄、波多黎各（第 129-2020 号法第 60 条附近只写买方连带担责）；美属萨摩亚读不到原文。
import { addDays, fineToday } from './fine-dispute.mjs';
import { recordsLaw } from './records-request.mjs';

const HOPB = 'https://www.hopb.co/';
const cert = (cite, url, shows = '', unless = '') => ({ kind: 'certificate', cite, url, shows, law: `Under ${cite}, a purchaser is not liable for an unpaid assessment greater than the amount in the certificate the association prepared for the sale${unless}.` });
const statement = (cite, url, shows = '', showsCite = '') => ({ kind: 'statement', cite, url, shows, showsCite, law: `Under ${cite}, a buyer who gets the association's written statement of unpaid assessments is not liable for the seller's unpaid assessments above the amount in it.` });
const binding = (cite, url, shows = '', showsCite = '', when = '') => ({ kind: 'binding', cite, url, shows, showsCite, law: `Under ${cite}, the association's written statement of unpaid assessments is binding on the association${when}.` });
const disclose = (cite, url, shows) => ({ kind: 'disclose', cite, url, shows, law: '' });
const both = (r) => ({ hoa: r, condo: r });

const KNEW = ', unless the purchaser had actual knowledge of it';
const ANTICIPATED = 'capital expenditures the association anticipates';
const NEXT_TWO = ' for the current and next two fiscal years';

/** hoa = 独栋小区，condo = 公寓；缺哪类就是哪类没读到条文，信里不引法条。 */
const RULES = {
  Alabama: { condo: cert('Ala. Code §35-8A-409(c)', `${HOPB}alabama-uniform-condominium-act-of-1991-chapter-8a`, 'any unpaid common expense or special assessments against the unit') },
  Alaska: both(cert('Alaska Stat. §34.08.590(c)', `${HOPB}alaska-uniform-common-interest-ownership-act-title-34-chapter-08`, `capital expenditures over $3,000 approved by the board${NEXT_TWO}`)),
  Arizona: {
    hoa: binding('A.R.S. §33-1807(J)', `${HOPB}arizona-planned-communities-act-ars-section-33-1801`, '', '', ' when a licensed escrow agency asked for it'),
    condo: binding('A.R.S. §33-1256(J)', `${HOPB}arizona-condominium-act-33-1201`, '', '', ' when a licensed escrow agency asked for it'),
  },
  California: both(disclose('California Civil Code §4525(a)', `${HOPB}california-davis-stirling-common-interest-development-act`, 'any change in the regular or special assessments that the board has approved but that is not yet due')),
  Colorado: both(binding('C.R.S. §38-33.3-316(8)', `${HOPB}colorado-common-interest-ownership-act-article-33-3`)),
  Connecticut: both(cert('Conn. Gen. Stat. §47-270(c)', `${HOPB}connecticut-common-interest-ownership-act-title-47-chapter-828`, 'capital expenditures over $1,000 approved by the board for the current and next fiscal year')),
  Delaware: both(cert('25 Del. C. §81-409(d)', `${HOPB}delaware-uniform-common-interest-ownership-act-title-25-chapter-81`, 'capital expenditures approved by the association for the current and succeeding fiscal years')),
  'District of Columbia': { condo: binding('D.C. Code §42-1903.13(h)', 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19', 'approved capital expenditures that are not in the current budget', 'D.C. Code §42-1904.11') },
  Florida: {
    hoa: { kind: 'statement', cite: 'Fla. Stat. §720.30851(3)', url: 'https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0720/Sections/0720.30851.html', shows: '', law: 'Under Fla. Stat. §720.30851(3), the association waives the right to collect money owed above the amounts in the estoppel certificate from a person who relied on it in good faith.' },
    condo: { kind: 'statement', cite: 'Fla. Stat. §718.116(8)(c)', url: `${HOPB}florida-condominium-act-chapter-718`, shows: '', law: 'Under Fla. Stat. §718.116(8)(c), the association waives the right to collect money owed above the amounts in the estoppel certificate from a person who relied on it in good faith.' },
  },
  Georgia: {
    hoa: binding('O.C.G.A. §44-3-225(d)', `${HOPB}georgia-property-owners-association-act-title-44-chapter-3-article-6`),
    condo: binding('O.C.G.A. §44-3-109(d)', `${HOPB}georgia-condominium-act-title-44-chapter-3-title-3`),
  },
  Guam: { condo: statement('21 GCA §45125', 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf') },
  Hawaii: {
    hoa: statement('HRS §421J-10.5(a)', `${HOPB}hawaii-planned-community-associations-title-23-chapter-421j`),
    condo: statement('HRS §514B-146(f)', `${HOPB}hawaii-condominium-property-act-title-28-chapter-514b`),
  },
  Idaho: { condo: binding('Idaho Code §55-1528(1)', `${HOPB}idaho-condominium-property-act-title-55-chapter-15`) },
  Illinois: {
    hoa: disclose('765 ILCS 160/1-35(d)', `${HOPB}illinois-common-interest-community-association-act-765-ilcs-160`, 'capital expenditures the association anticipates within the current or next two fiscal years'),
    condo: disclose('765 ILCS 605/22.1', `${HOPB}illinois-condominium-property-act-765-ilcs-605`, 'capital expenditures the association anticipates within the current or next two fiscal years'),
  },
  Indiana: { condo: statement('Ind. Code §32-25-5-2', `${HOPB}indiana-condominium-act-title-32-article-25`) },
  Iowa: { condo: statement('Iowa Code §499B.19', `${HOPB}iowa-horizontal-property-act-condominiums-title-xii-chapter-499b`) },
  Kansas: {
    hoa: statement('K.S.A. §58-3711 (townhouses)', `${HOPB}kansas-townhouse-ownership-act-chapter-58-article-37`),
    condo: statement('K.S.A. §58-3124', `${HOPB}kansas-apartment-ownership-act-chapter-58-article-31`),
  },
  Kentucky: { condo: binding('KRS §381.9193(8)', 'https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=36861') },
  Louisiana: { condo: disclose('La. R.S. §9:1124.107', `${HOPB}louisiana-condominium-act-title-9-section-1141`, `capital expenditures approved by the association${NEXT_TWO}`) },
  Maine: { condo: cert('33 M.R.S. §1604-108(c)', `${HOPB}maine-condominium-act-title-33-chapter-31`, ANTICIPATED) },
  Maryland: { condo: cert('Md. Code, Real Prop. §11-135(d)', `${HOPB}maryland-condominium-act-title-11`, 'approved capital expenditures planned at the time of the sale that are not in the current budget') },
  Massachusetts: { condo: binding('M.G.L. c. 183A, §6(d)', `${HOPB}massachusetts-condominium-statute-part-ii-title-i-chapter-183a`) },
  Michigan: { condo: statement('MCL §559.211', `${HOPB}michigan-condominium-act-59-of-1978`) },
  Minnesota: both({ kind: 'certificate', cite: 'Minn. Stat. §515B.4-107(e)', url: `${HOPB}minnesota-common-interest-ownership-act-chapter-515b`, shows: `extraordinary expenditures the association has approved but not yet assessed${NEXT_TWO}`, law: 'Under Minn. Stat. §515B.4-107(e), a purchaser is not liable for an unpaid common expense assessment, including a special assessment, that is not set forth in the resale disclosure certificate. Increases approved later are an exception.' }),
  Missouri: { condo: cert('Mo. Rev. Stat. §448.4-109', `${HOPB}missouri-uniform-condominium-act-title-xxix-section-448`, `${ANTICIPATED}${NEXT_TWO}`) },
  Montana: { condo: statement('Mont. Code §70-23-611', `${HOPB}montana-unit-ownership-act-condominiums-title-70-chapter-23`) },
  Nebraska: { condo: cert('Neb. Rev. Stat. §76-884(c)', `${HOPB}nebraska-condominium-act-chapter-76`) },
  Nevada: both(cert('NRS §116.4109', `${HOPB}nevada-uniform-common-interest-ownership-act-chapter-116`, 'all current and expected fees or charges for the home, including assessments')),
  'New Hampshire': { condo: binding('RSA §356-B:46(VIII)', `${HOPB}new-hampshire-condominium-act-title-xxxi-chapter-356b`, 'capital and major maintenance expenditures anticipated within the current or next two fiscal years', 'RSA §356-B:58') },
  'New Jersey': {
    hoa: statement('N.J.S.A. §45:22A-44.1(d)', `${HOPB}new-jersey-planned-real-estate-development-full-disclosure-act-predfda-chapter-45-22a-21`),
    condo: statement('N.J.S.A. §46:8B-21(d)', `${HOPB}new-jersey-condominium-act-chapter-46-8b`),
  },
  'New Mexico': {
    hoa: cert('NMSA §47-16-12(C)', `${HOPB}new-mexico-homeowner-association-act-chapter-47-article-16`),
    condo: cert('NMSA §47-7D-9', `${HOPB}new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d`, `${ANTICIPATED}${NEXT_TWO}`),
  },
  'New York': { condo: statement('Real Property Law §339-z', 'https://newyork.public.law/laws/n.y._real_property_law_article_9-b') },
  'North Carolina': {
    hoa: binding('N.C. Gen. Stat. §47F-3-118(b)', `${HOPB}north-carolina-hoa-laws-planned-community-act-chapter-47f`),
    condo: binding('N.C. Gen. Stat. §47C-3-118(b)', `${HOPB}north-carolina-hoa-laws-condominium-act-chapter-47c`),
  },
  'Northern Mariana Islands': { condo: binding('2 CMC §6315(g)', 'https://cnmilaw.gov/docs/cmc_section/T2/6315.pdf') },
  Oklahoma: { condo: statement('60 O.S. §525', `${HOPB}oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530`) },
  Oregon: {
    hoa: statement('ORS §94.712', 'https://www.oregonlegislature.gov/bills_laws/ors/ors094.html'),
    condo: statement('ORS §100.475(3)(b)', 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html'),
  },
  Pennsylvania: {
    hoa: cert('68 Pa.C.S. §5407(c)', 'https://cdn.attorneygeneral.gov/wp-content/uploads/Uniform-Planned-Community-Act.pdf', `capital expenditures the association proposes${NEXT_TWO}`),
    condo: cert('68 Pa.C.S. §3407(c)', 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.034..HTM', `capital expenditures the association proposes${NEXT_TWO}`),
  },
  'Rhode Island': { condo: cert('R.I. Gen. Laws §34-36.1-4.09(c)', 'https://webserver.rilegislature.gov/statutes/title34/34-36.1/34-iv/34-36.1-4.09.htm', ANTICIPATED) },
  'South Carolina': { condo: statement('S.C. Code §27-31-220', 'https://www.scstatehouse.gov/code/t27c031.php') },
  Tennessee: { condo: disclose('Tenn. Code §66-27-502', `${HOPB}tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5`, 'the current monthly assessment and any special assessment that applies to the unit') },
  Texas: {
    hoa: { kind: 'certificate', cite: 'Tex. Prop. Code §207.005(a)', url: 'https://texas.public.law/statutes/tex._prop._code_section_207.005', shows: 'any special assessment already approved and due after the certificate is delivered, and approved capital expenditures', showsCite: 'Tex. Prop. Code §207.003(b)', law: 'Under Tex. Prop. Code §207.005(a), a buyer is not liable for a debt to the association that existed when the resale certificate was prepared and that the certificate did not disclose.' },
    condo: { kind: 'certificate', cite: 'Tex. Prop. Code §82.157(e)', url: 'https://texas.public.law/statutes/tex._prop._code_section_82.157', shows: 'capital expenditures approved for the next 12 months', showsCite: 'Tex. Prop. Code §82.157(a)', law: 'Under Tex. Prop. Code §82.157(e), a purchaser who relies on the resale certificate is not liable for a debt or claim that is not disclosed in it.' },
  },
  'U.S. Virgin Islands': { condo: statement('28 V.I.C. §923', 'https://usvipublicrecords.com/law/code/title-28') },
  Utah: {
    hoa: statement('Utah Code §57-8a-311(2)', 'https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf'),
    condo: statement('Utah Code §57-8-25', 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf'),
  },
  Vermont: both(cert('27A V.S.A. §4-109(c)', 'https://legislature.vermont.gov/statutes/fullchapter/27A/004')),
  Virginia: both({ ...cert('Va. Code §55.1-2313(B)', 'https://law.lis.virginia.gov/vacode/title55.1/chapter23.1/section55.1-2313/', 'approved additional or special assessments and approved capital expenditures'), showsCite: 'Va. Code §55.1-2310(A)' }),
  Washington: {
    hoa: cert('RCW §64.90.640(3)', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true', 'special assessments that were levied and not yet paid, even if not yet due'),
    condo: cert('RCW §64.34.425(3)', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true', 'special assessments that were levied and not yet paid, even if not yet due', KNEW),
  },
  'West Virginia': both(cert('W. Va. Code §36B-4-109(c)', `${HOPB}west-virginia-uniform-common-interest-ownership-act-chapter-36b`, ANTICIPATED)),
  Wisconsin: { condo: statement('Wis. Stat. §703.165(4)', 'https://docs.legis.wisconsin.gov/statutes/statutes/703/165') },
};

export const BUYER_STATES = Object.keys(RULES);
/** 公寓和独栋小区条文不同（或只有一类有）的州，页面才问是不是公寓。 */
export const BUYER_KIND_STATES = BUYER_STATES.filter((s) => RULES[s].hoa !== RULES[s].condo);
/** @returns {any} */
export const buyerRule = (state = '', condo = false) => RULES[state]?.[condo ? 'condo' : 'hoa'] ?? null;

/** 转售文件要写什么，条文在同一条的开头那款，不在担责那一款，所以引整条、去掉款号。 */
const showsCite = (r) => r.showsCite || (r.kind === 'disclose' ? r.cite : r.cite.replace(/(\([0-9A-Za-z]+\))+$/, ''));

/** 页面上给业主看的一句。 */
export function buyerLawFact(state = '', condo = false) {
  const r = buyerRule(state, condo);
  if (!r) return '';
  const paper = r.shows ? `The resale papers must show ${r.shows} (${showsCite(r)}).` : '';
  return [paper, r.law, r.law ? 'None of this covers a charge first approved after you closed.' : ''].filter(Boolean).join(' ');
}

/**
 * 两件事对上以后是哪种情况。papers：unknown | listed | missing；timing：unknown | approved | discussed | after。
 * @returns {'ask' | 'yours' | 'approved' | 'discussed'}
 */
export function buyerCase({ papers = '', timing = '' } = {}) {
  if (papers === 'listed' || timing === 'after') return 'yours';
  if (papers !== 'missing' || !['approved', 'discussed'].includes(timing)) return 'ask';
  return timing === 'approved' ? 'approved' : 'discussed';
}
/** 这封信寄给谁：过户前已通过的先找协会；只是讨论过的，协会的证明书管不到，先问卖方。用户自己选了就听用户的。 */
export function buyerRecipient(a = {}) {
  const c = buyerCase(a);
  if (c === 'ask' || c === 'yours') return 'association';
  return a.sendTo === 'seller' || a.sendTo === 'association' ? a.sendTo : c === 'approved' ? 'association' : 'seller';
}

const t = (x) => String(x || '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '');
const sign = (name, home) => ([t(name), t(home)].filter(Boolean).length ? ['', ...[t(name), t(home)].filter(Boolean)] : []);

export function buyerAssessmentLetter({ state = '', condo = false, papers = '', timing = '', sendTo = '', closingDate = '', charge = '', hoaName = '', name = '', home = '', today = fineToday() } = {}) {
  const c = buyerCase({ papers, timing });
  const r = buyerRule(state, condo);
  const due = addDays(today, 14);
  const what = t(charge);
  const place = t(home) ? ` at ${t(home)}` : '';
  const closed = t(closingDate) ? `I closed on my home${place} on ${t(closingDate)}.` : `I recently bought my home${place}.`;
  const shows = r?.shows ? `Under ${showsCite(r)}, the resale papers must show ${r.shows}.` : '';

  if (buyerRecipient({ papers, timing, sendTo }) === 'seller') return [
    'To the seller of my home, through the title or closing company',
    '',
    `${closed} The association is now charging owners an assessment${what ? `: ${what}` : ''}.`,
    c === 'approved'
      ? 'As I understand it, the association approved this before the closing. The resale papers I received did not mention it.'
      : 'As I understand it, the association was already discussing this, or already had the loan or project behind it, before the closing. The resale papers I received did not mention it.',
    'You may not have known. The association may have left it out of what it gave you.',
    '',
    `Please tell me by ${due}:`,
    '1. Whether you knew about this charge, or the loan or project behind it, before the closing, and when you learned of it.',
    '2. What the association sent you about it. Please attach any notice, minutes or email.',
    '3. If our purchase contract or the disclosures you signed make this your cost, whether you will pay it. If you think they do not, please point me to the part you rely on.',
    '',
    'To the title or closing company: please forward this to the seller. Please also send me the statement or certificate the association gave you for this sale, and the page of the contract or settlement papers that covers association assessments.',
    ...sign(name, home),
  ].join('\n');

  const to = t(hoaName) ? `To the Board of Directors and the manager, ${t(hoaName)}` : 'To the Board of Directors and the manager';

  if (c === 'yours') return [
    to,
    '',
    `${closed} I received the assessment${what ? `: ${what}` : ''}.`,
    '',
    `So that I can plan for it, please send me by ${due}:`,
    '1. The amount for my home and how it was calculated.',
    '2. Each due date, and any interest or late charge that would apply.',
    '3. Whether I can pay in installments, and on what terms.',
    '4. The minutes of the meeting where it was approved.',
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');

  if (c === 'ask') {
    const law = recordsLaw(state, condo);
    return [
      to,
      '',
      `${closed} The association is now charging me an assessment${what ? `: ${what}` : ''}.`,
      'I want to know whether this charge falls to me or to the previous owner. These papers should settle it.',
      '',
      `Please send me by ${due}:`,
      '1. The resale certificate, estoppel certificate or statement of assessments the association gave out for the sale of my home, with everything attached to it. If none was given out, please say so.',
      '2. The date the board or the owners first discussed this charge, or the loan or project behind it, and the minutes of that meeting.',
      '3. The date the charge was approved, the minutes, and the notice sent to owners.',
      ...(shows ? ['', shows] : []),
      ...(law ? ['', `Association records are open to owners under ${law}, as applicable.`] : []),
      '',
      'If the charge was disclosed for the sale, or first came up after I closed, please point me to the page that shows it. If I pay anything in the meantime, that does not mean I agree that the charge is mine.',
      '',
      'Please reply to this email.',
      ...sign(name, home),
    ].join('\n');
  }

  const approved = c === 'approved';
  return [
    to,
    '',
    `${closed} The association is now charging me an assessment${what ? `: ${what}` : ''}.`,
    approved
      ? 'As I understand it, this was approved before I closed. The resale papers I received did not mention it.'
      : 'As I understand it, this was already being discussed, or the loan or project behind it already existed, before I closed. The resale papers I received did not mention it.',
    ...(shows || (approved && r?.law) ? ['', [shows, approved ? r?.law : ''].filter(Boolean).join(' ')] : []),
    '',
    `Please do this by ${due}:`,
    ...(approved
      ? [r?.kind === 'certificate'
          ? '1. Compare the charge with that certificate. If it was already approved and unpaid when the certificate was prepared, and is not in it, take it off my account.'
          : r?.law
            ? '1. Compare the charge with what the association stated for the sale. If any part was already due and unpaid on that date and was not in the statement, take that part off my account.'
            : '1. Tell me why the charge was not in the papers for the sale, and whether the association will bill the previous owner for it.',
        '2. If you believe the charge is mine, tell me why in writing, with the page of the governing documents you rely on.']
      : ['1. Tell me why it was not in the papers for the sale.',
        '2. Send me the minutes of each meeting before my closing where it was discussed.']),
    '3. Send me a copy of the certificate or statement the association gave out for the sale.',
    '',
    'If I pay anything in the meantime, that does not mean I agree that the charge is mine. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
