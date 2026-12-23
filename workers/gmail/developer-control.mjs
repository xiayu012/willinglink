// 开发商控制期（2026-12-23）：法律规定业主什么时候能自己选董事、控制期最晚何时结束。起因 r/HOA 1x0vyuw（德州，小区两年、剩不到 15 块地没卖，董事会是开发商一家三口，要涨会费）。
// 56 个辖区读过条文（出处见 law-sweeps.mjs 的“开发商控制期”）。只收按“卖出多少”算得出的节点；按年限的只在条文写着“以先到者为准”时附带一句。
// 读过但不收的：犹他公寓（四分之三、年限、加建完三样“以最后发生的为准”，单看卖出比例推不出来）；肯塔基和北卡独栋（只叫声明书自己写明，没有比例）；
//   佐治亚独栋（44-3-232.1 没有比例，只有开发商不履行几项义务时业主可以 30 天后起诉）；纽约（只有发售文件披露要求）；波多黎各以外的属地关岛、维尔京没有，美属萨摩亚读不到。
//   得州 209.0052 的关联交易规则在开发期内不适用，不引。
// 加州是房地产专员的规章（10 CCR），管的是要拿公开报告的新小区，要求写进小区文件；戴维斯-斯特林法里没有。
// 这个文件只放表和句子，不引别的模块：special-meeting-states.mjs 也要用它。

const HOPB = 'https://www.hopb.co/';
const THIRD = 1 / 3;
/** 卖到 at 以后，owners 该选到多少席。within：天数 | 'once'（到了就算）| 'before'（卖到之前就该选）| '3 months'。seats：比例 | 'one' | 'all' | 'allbutone' | 'majority' | 'committee'。 */
const step = (at, within, seats, more = {}) => ({ at, within, seats, ...more });
const STOP2 = 'two years after the developer stops offering homes for sale';
const both = (r) => ({ hoa: r, condo: r });
/** 统一法那一类：25% → 一席且不少于 25%；50% → 三分之一；75% → 控制期结束。 */
const uniform = (partial, end, url, { days = 60, endDays = days, endAt = 0.75, or = STOP2, half = THIRD } = {}) => ({
  url,
  steps: [step(0.25, days, 0.25, { min1: true, cite: partial }), step(0.5, days, half, { cite: partial }), step(endAt, endDays, 'all', { cite: end, or })],
});
const only = (cite, url, steps, more = {}) => ({ url, steps: steps.map((s) => ({ cite, ...s })), ...more });

const NV = 'https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116';
const FL_KEEP = 'the developer may keep one seat while it still has at least 5% of the homes for sale';
// 华盛顿州（2026-12-23，r/HOA bunkv9：2007 年的八户小区）：64.90 章只管 2018 年 7 月 1 日起设立的小区（RCW 64.90.360(2)，2028 年起才管全部）。
//   更早的公寓看 64.34.308(5)(b)、(6)，这一章管 1990 年 7 月 1 日以后设立的（64.34.010(1)）；更早的独栋小区看 64.38，那一章没有写开发商何时交权，信里不引法。
const WA = {
  ...uniform('RCW §64.90.415', 'RCW §64.90.415', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true'),
  limit: 'This law covers communities created on or after July 1, 2018, and older ones that chose it in their documents.',
};
const WA_OLD_CONDO = uniform('RCW §64.34.308(6)', 'RCW §64.34.308(5)(b)', 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true', { or: 'two years after the last recorded sale of a unit' });

/** hoa = 独栋小区，condo = 公寓；缺哪类就是哪类没读到按比例的规定。basis：interest = 按公用部分的产权份额算，votes = 按票数算，existing = 按已经建出来的算；不写就是按计划总户数。 */
const RULES = {
  Alabama: { condo: uniform('Ala. Code §35-8A-303(e)', 'Ala. Code §35-8A-303(d)', `${HOPB}alabama-uniform-condominium-act-of-1991-chapter-8a`, { days: 90, endDays: 60 }) },
  Alaska: both(uniform('Alaska Stat. §34.08.330(e)', 'Alaska Stat. §34.08.330(d)', `${HOPB}alaska-uniform-common-interest-ownership-act-title-34-chapter-08`)),
  Arizona: { condo: only('A.R.S. §33-1243(E)', `${HOPB}arizona-condominium-act-33-1201`, [step(0.75, 90, 'all', { or: 'four years after the developer stops offering homes for sale' })]) },
  California: both({
    url: 'https://www.law.cornell.edu/regulations/california/10-CCR-2792.19',
    steps: [step(0.51, 45, 0.2, {
      cite: '10 CCR §2792.19(c)(1)',
      text: 'Under 10 CCR §2792.17(a), which covers new subdivisions sold under a state public report, the first owners meeting must be held within 45 days after 51% of the homes in the first report are sold (when the report covers 50 or more), and never later than six months after the first sale. Under 10 CCR §2792.19(c)(1), from the first election on and while the developer holds most of the votes, at least 20% of the board must be elected solely by the votes of owners other than the developer.',
    })],
  }),
  Colorado: both(uniform('C.R.S. §38-33.3-303(6)', 'C.R.S. §38-33.3-303(5)', `${HOPB}colorado-common-interest-ownership-act-article-33-3`, { or: '' })),
  Connecticut: both({ url: `${HOPB}connecticut-common-interest-ownership-act-title-47-chapter-828`, steps: [step(THIRD, 60, THIRD, { min1: true, cite: 'Conn. Gen. Stat. §47-245(e)' }), step(0.6, 60, 'all', { cite: 'Conn. Gen. Stat. §47-245(d)', or: STOP2 })] }),
  Delaware: both(uniform('25 Del. C. §81-303(d)', '25 Del. C. §81-303(c)', `${HOPB}delaware-uniform-common-interest-ownership-act-title-25-chapter-81`)),
  'District of Columbia': { condo: { basis: 'interest', url: 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19', steps: [step(0.25, 'before', 0.25, { cite: 'D.C. Code §42-1903.02(d)' }), step(0.5, 'before', THIRD, { cite: 'D.C. Code §42-1903.02(d)' }), step(0.75, 'once', 'all', { cite: 'D.C. Code §42-1903.02(a)' })] } },
  Florida: {
    hoa: { builders: 'Homes bought by builders for resale do not count.', url: 'https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All', steps: [step(0.5, 'once', 'one', { cite: 'Fla. Stat. §720.307(2)' }), step(0.9, '3 months', 'majority', { cite: 'Fla. Stat. §720.307(1)', keep: FL_KEEP })] },
    condo: { url: `${HOPB}florida-condominium-act-chapter-718`, steps: [step(0.15, 'once', THIRD, { cite: 'Fla. Stat. §718.301(1)' }), step(0.9, '3 months', 'majority', { cite: 'Fla. Stat. §718.301(1)', or: 'three years after 50% are conveyed' })], next: 'if the association does not call that election, any unit owner may give the notice for it (Fla. Stat. §718.301(2))' },
  },
  Georgia: { condo: { basis: 'interest', url: `${HOPB}georgia-condominium-act-title-44-chapter-3-title-3`, steps: [step(0.8, 'once', 'all', { cite: 'O.C.G.A. §44-3-101(a)', unless: 'unless the developer still holds an option to add property' })], next: 'if the developer does not carry out its duties to the association within 30 days after an owner\'s certified letter, the owner may ask the superior court to order it (O.C.G.A. §44-3-101(c))' } },
  Hawaii: { condo: only('HRS §514B-106(d)', `${HOPB}hawaii-condominium-property-act-title-28-chapter-514b`, [step(0.75, 60, 'all', { or: STOP2 })], { basis: 'interest' }) },
  Idaho: { hoa: { builders: 'Lots bought by a builder to sell finished homes do not count.', limit: 'This law covers associations formed after July 1, 2025.', url: 'https://legislature.idaho.gov/statutesrules/idstat/title55/t55ch32/sect55-3204a/', steps: [step(0.75, 180, THIRD, { cite: 'Idaho Code §55-3204A(1)(b)' })], extra: 'Once 95% of the development is built and occupied, the developer must begin handing over full control and finish within 12 months (Idaho Code §55-3204A(1)(c)).', next: 'an owner may ask a court to order compliance 30 days after written notice to the developer (Idaho Code §55-3204A(3))' } },
  Illinois: {
    hoa: only('765 ILCS 160/1-50(b)', `${HOPB}illinois-common-interest-community-association-act-765-ilcs-160`, [step(0.75, 60, 'all', { or: 'three years after the declaration was recorded' })], { extra: 'The developer must give at least 21 days\' notice of that meeting.' }),
    condo: only('765 ILCS 605/18.2(b)', `${HOPB}illinois-condominium-property-act-765-ilcs-605`, [step(0.75, 60, 'all', { or: 'three years after the declaration was recorded' })], { extra: 'The developer must give at least 21 days\' notice of that meeting.' }),
  },
  Kentucky: { condo: uniform('KRS §381.9169(5)', 'KRS §381.9169(4)', `${HOPB}kentucky-condominium-act`) },
  Louisiana: { hoa: only('La. R.S. §9:1141.22(B)', `${HOPB}louisiana-homeowners-association-act-title-9-section-1141`, [step(0.75, 120, 'all', { unless: 'unless the declaration reserved the right to add land' })]) },
  Maine: { condo: only('33 M.R.S. §1603-103(d)', `${HOPB}maine-condominium-act-title-33-chapter-31`, [step(0.75, 60, 'all')]) },
  Maryland: {
    hoa: only('Md. Code, Real Prop. §11B-106.1(a)', `${HOPB}maryland-homeowners-association-act-title-11b`, [step(0.75, 60, 'all')], { extra: 'The documents may set a lower percentage.' }),
    condo: only('Md. Code, Real Prop. §11-109(c)(16)', `${HOPB}maryland-condominium-act-title-11`, [step(0.5, 60, 'all')], { basis: 'votes', extra: 'The documents may set a lower percentage.' }),
  },
  Michigan: { condo: { url: `${HOPB}michigan-condominium-act-59-of-1978`, steps: [step(0.25, 120, 0.25, { min1: true, cite: 'MCL §559.152(2)' }), step(0.5, 120, THIRD, { cite: 'MCL §559.152(2)' }), step(0.75, 120, 'allbutone', { cite: 'MCL §559.152(2)' })] } },
  Minnesota: both(only('Minn. Stat. §515B.3-103(d)', `${HOPB}minnesota-common-interest-ownership-act-chapter-515b`, [step(0.5, 60, THIRD), step(0.75, 60, 'all')], { next: 'if the board does not call that meeting, owners other than the developer may have it called themselves (Minn. Stat. §515B.3-103(d)(3))' })),
  Missouri: { condo: uniform('Mo. Rev. Stat. §448.3-103(5)', 'Mo. Rev. Stat. §448.3-103(4)', `${HOPB}missouri-uniform-condominium-act-title-xxix-section-448`) },
  Nebraska: { condo: { url: `${HOPB}nebraska-condominium-act-chapter-76`, steps: [step(0.5, 60, 0.25, { min1: true, cite: 'Neb. Rev. Stat. §76-861(e)' }), step(0.9, 60, 'all', { cite: 'Neb. Rev. Stat. §76-861(d)', or: STOP2 })] } },
  Nevada: both({
    url: NV,
    steps: [step(0.25, 60, 0.25, { min1: true, cite: 'NRS §116.31032(2)' }), step(0.5, 60, THIRD, { cite: 'NRS §116.31032(3)' }), step(0.75, 60, 'all', { cite: 'NRS §116.31032(1)', or: 'five years after the developer stops offering homes for sale' })],
    // 一千户以上的社区另有一套比例。
    big: { from: 1000, steps: [step(0.15, 60, 0.25, { min1: true, cite: 'NRS §116.31032(2)' }), step(0.5, 60, THIRD, { cite: 'NRS §116.31032(3)' }), step(0.9, 60, 'all', { cite: 'NRS §116.31032(1)', or: 'five years after the developer stops offering homes for sale' })] },
  }),
  'New Hampshire': { condo: uniform('RSA §356-B:40(V)', 'RSA §356-B:40(IV)', `${HOPB}new-hampshire-condominium-act-title-xxxi-chapter-356b`, { half: 0.5, endAt: 0.6 }) },
  'New Jersey': {
    hoa: only('N.J.S.A. §45:22A-47(a)', `${HOPB}new-jersey-planned-real-estate-development-full-disclosure-act-predfda-chapter-45-22a-21`, [step(0.25, 60, 0.25), step(0.5, 60, 0.4), step(0.75, 60, 'all', { keep: 'the developer may keep one seat while it still has homes to sell' })]),
    condo: only('N.J.S.A. §46:8B-12.1(a)', `${HOPB}new-jersey-condominium-act-chapter-46-8b`, [step(0.25, 'once', 0.25), step(0.5, 'once', 0.4), step(0.75, 'once', 'all', { keep: 'the developer may keep one seat while it still has homes to sell' })], { extra: 'The association must call that meeting within 30 days (N.J.S.A. §46:8B-12.1(b)).', next: 'if the association does not call the meeting, any unit owner may (N.J.S.A. §46:8B-12.1(b))' }),
  },
  'New Mexico': {
    hoa: uniform('NMSA §47-16-8', 'NMSA §47-16-8', `${HOPB}new-mexico-homeowner-association-act-chapter-47-article-16`, { half: 0.33 }),
    // 公寓：50% 那一步是开发商从业主里指定，不是业主选，所以不收，只收控制期结束。
    condo: only('NMSA §47-7C-3(D)', `${HOPB}new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d`, [step(0.9, 180, 'all', { or: STOP2 })]),
  },
  'North Carolina': { condo: uniform('N.C. Gen. Stat. §47C-3-103(e)', 'N.C. Gen. Stat. §47C-3-103(d)', `${HOPB}north-carolina-hoa-laws-condominium-act-chapter-47c`, { endDays: 120, half: 0.33 }) },
  'Northern Mariana Islands': { condo: { url: 'https://cnmilaw.gov/docs/cmc_section/T2/6303.pdf', steps: [step(0.25, 60, 0.25, { cite: '2 CMC §6303(d)' }), step(0.5, 60, THIRD, { cite: '2 CMC §6303(d)' }), step(0.75, 60, 'all', { cite: '2 CMC §6303(c)' })] } },
  Ohio: { condo: { basis: 'interest', url: 'https://codes.ohio.gov/ohio-revised-code/chapter-5311', steps: [step(0.25, 60, THIRD, { cite: 'Ohio Rev. Code §5311.08(C)(2)' }), step(0.75, 60, 'all', { cite: 'Ohio Rev. Code §5311.08(D)' })] } },
  Oregon: {
    // 独栋：法条没有比例能算出“控制期结束”，只有过渡委员会这一步；移交大会看声明书里保留的控制期。
    hoa: only('ORS §94.604(1)', 'https://www.oregonlegislature.gov/bills_laws/ors/ors094.html', [step(0.5, 60, 'committee')], { basis: 'existing', limit: 'This law covers communities of 20 lots or more.', extra: 'The developer must also call the turnover meeting within 90 days after its control period ends (ORS §94.609(1)).', next: 'if the developer does not call these meetings, any owner may (ORS §94.604(3) and §94.609(3))' }),
    condo: { url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html', steps: [step(0.5, 60, 'committee', { cite: 'ORS §100.205' }), step(0.75, 90, 'all', { cite: 'ORS §100.200(2) and §100.210(1)' })], next: 'if the developer does not call the meeting, a unit owner may (ORS §100.210(3))' },
  },
  Pennsylvania: {
    hoa: uniform('68 Pa.C.S. §5303(d)', '68 Pa.C.S. §5303(c)', 'https://cdn.attorneygeneral.gov/wp-content/uploads/Uniform-Planned-Community-Act.pdf', { half: 0.33 }),
    condo: { url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.033..HTM', steps: [step(0.25, 60, 0.25, { cite: '68 Pa.C.S. §3303(d)' }), step(0.5, 60, THIRD, { cite: '68 Pa.C.S. §3303(d)' }), step(0.75, 180, 'all', { cite: '68 Pa.C.S. §3303(c)' })] },
  },
  'Puerto Rico': { condo: only('Act 129-2020 §33', 'https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf', [step(0.5, 'once', 'all')], { next: 'any owner may call the special meeting that elects the board, at any time (Act 129-2020 §33)' }) },
  'Rhode Island': { condo: uniform('R.I. Gen. Laws §34-36.1-3.03(e)', 'R.I. Gen. Laws §34-36.1-3.03(d)', 'https://webserver.rilegislature.gov/statutes/title34/34-36.1/34-iii/34-36.1-3.03.htm', { endAt: 0.8 }) },
  Tennessee: { condo: { url: `${HOPB}tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5`, steps: [step(0.25, 120, 'one', { cite: 'Tenn. Code §66-27-403(d)' }), step(0.75, 120, 'all', { cite: 'Tenn. Code §66-27-403(c)', or: 'five years after the first sale (seven if more than 100 homes may be built)' })], limit: 'This law covers condominiums created after January 1, 2009.', older: [{ before: 2009, rule: null }] } },
  Texas: {
    hoa: only('Tex. Prop. Code §209.00591(c)', 'https://statutes.capitol.texas.gov/Docs/PR/htm/PR.209.htm', [step(0.75, 120, THIRD)], { builders: 'Lots owned by a builder do not count as sold.', extra: 'If the declaration does not say how many lots may be created, the election is due by the tenth anniversary of the date it was recorded.' }),
    condo: { url: `${HOPB}texas-uniform-condominium-act-title-7-chapter-82`, steps: [step(0.5, 120, THIRD, { cite: 'Tex. Prop. Code §82.103(d)' }), step(0.75, 120, 'all', { cite: 'Tex. Prop. Code §82.103(c)' })] },
  },
  Utah: { hoa: only('Utah Code §57-8a-502(1)', 'https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf', [step(0.8, 60, 'all', { unless: 'unless the declaration says otherwise' })]) },
  Vermont: both(uniform('27A V.S.A. §3-103(e)', '27A V.S.A. §3-103(d)', 'https://legislature.vermont.gov/statutes/fullchapter/27A/003')),
  Virginia: { condo: only('Va. Code §55.1-1943(A)', 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/article3/', [step(0.75, 'once', 'all')], { basis: 'interest' }) },
  Washington: { hoa: { ...WA, older: [{ before: 2018, rule: null }] }, condo: { ...WA, older: [{ before: 1991, rule: null }, { before: 2018, rule: WA_OLD_CONDO }] } },
  'West Virginia': both(uniform('W. Va. Code §36B-3-103(e)', 'W. Va. Code §36B-3-103(d)', `${HOPB}west-virginia-uniform-common-interest-ownership-act-chapter-36b`)),
  Wisconsin: { condo: { basis: 'interest', url: 'https://docs.legis.wisconsin.gov/statutes/statutes/703', steps: [step(0.25, 'before', 0.25, { cite: 'Wis. Stat. §703.15(2)(d)' }), step(0.5, 'before', THIRD, { cite: 'Wis. Stat. §703.15(2)(d)' }), step(0.75, 30, 'all', { cite: 'Wis. Stat. §703.15(2)(c)' })] } },
};

export const CONTROL_STATES = Object.keys(RULES);
/** 公寓和独栋条文不同（或只有一类有）的州，页面才问是不是公寓。 */
export const CONTROL_KIND_STATES = CONTROL_STATES.filter((s) => RULES[s].hoa !== RULES[s].condo);
/** 这部法只管某年以后设立的小区的州：页面才问哪年建的。 */
export const CONTROL_YEAR_STATES = CONTROL_STATES.filter((s) => RULES[s].hoa?.older || RULES[s].condo?.older);
/** year：小区哪年设立（没说就是 0，按现行法算，信里写明范围）。 @returns {any} */
export const controlRule = (state = '', condo = false, year = 0) => {
  const rule = RULES[state]?.[condo ? 'condo' : 'hoa'] ?? null;
  const old = year ? rule?.older?.find((o) => year < o.before) : null;
  return old ? old.rule : rule;
};
/** 这么大的社区用哪一套比例（内华达一千户以上另有一套）。 */
export const stepsFor = (rule, total = 0) => (rule.big && total >= rule.big.from ? rule.big.steps : rule.steps);

export const pct = (x) => (Math.abs(x - THIRD) < 1e-9 ? 'one-third' : x === 0.5 ? 'half' : `${Math.round(x * 100)}%`);
const HOMES = { interest: (p) => `homes carrying ${p} of the ownership interests`, votes: (p) => `homes carrying ${p} of the votes`, existing: (p) => `${p} of the existing homes` };
const markOf = (rule, s) => (HOMES[rule.basis] || ((p) => `${p} of the homes planned for the community`))(pct(s.at));

/** 该选到多少（没给董事会人数时用）。 */
export function seatShare(s) {
  if (s.seats === 'one') return 'at least one director';
  if (s.seats === 'all') return 'the board';
  if (s.seats === 'allbutone') return 'every director except one';
  if (s.seats === 'majority') return 'at least a majority of the board';
  if (s.seats === 'committee') return 'a transitional advisory committee';
  return `at least ${s.min1 ? 'one director and no less than ' : ''}${pct(s.seats)} of the board`;
}

/** 一个节点写成一句法条。 */
export function stepLaw(rule, s) {
  if (s.text) return s.text;
  const sold = `${markOf(rule, s)} are conveyed to owners other than the developer`;
  const when = s.within === 'once' ? `once ${sold}` : s.within === 'before' ? `before ${sold}` : `no later than ${s.within === '3 months' ? 'three months' : `${s.within} days`} after ${sold}`;
  const what = s.seats === 'all' ? 'the developer\'s control of the board ends and the owners elect the board'
    : s.seats === 'committee' ? 'the developer must call a meeting where owners choose a transitional advisory committee'
      : `those owners elect ${seatShare(s)}`;
  return `Under ${s.cite}, ${when}${s.or ? `, or ${s.or}, whichever comes first` : ''}, ${what}${s.keep ? ` (${s.keep})` : ''}${s.unless ? `, ${s.unless}` : ''}.`;
}

/** 同一条的短写法，页面和邮件里几条连着念用。 */
export function stepShort(rule, s) {
  if (s.text) return s.text;
  const sold = `${markOf(rule, s).replace(' planned for the community', '')} are sold`;
  const when = s.within === 'once' ? `once ${sold}` : s.within === 'before' ? `before ${sold}` : `within ${s.within === '3 months' ? 'three months' : `${s.within} days`} after ${sold}`;
  const what = s.seats === 'all' ? 'The developer\'s control ends and owners elect the board' : s.seats === 'committee' ? 'The developer must call a meeting where owners choose a transitional advisory committee' : `Owners elect ${seatShare(s)}`;
  return `${what} ${when}${s.or ? `, or ${s.or} if that comes first` : ''}${s.unless ? `, ${s.unless}` : ''} (${s.cite})${s.keep ? `; ${s.keep}` : ''}.`;
}

/** 这个州的全部节点，一段话；没有规定返回空字符串。 */
export function controlFact(state = '', condo = false, total = 0, year = 0) {
  const r = controlRule(state, condo, year);
  if (!r) return '';
  return [...stepsFor(r, total).map((s) => stepShort(r, s)), r.extra, r.builders, r.limit].filter(Boolean).join(' ');
}

/** 联名请愿那边用的一段（开会、选举凑票的页面和邮件）：独栋和公寓不同就分开写。没有规定返回 null。 */
export function developerTool(state) {
  const r = RULES[state];
  if (!r) return null;
  const lead = 'If the developer still controls the board, count the homes sold to anyone else.';
  if (r.hoa === r.condo || r.hoa?.steps === r.condo?.steps) return `${lead} ${controlFact(state)}`;
  return [lead, r.hoa && `Planned communities: ${controlFact(state)}`, r.condo && `Condominiums: ${controlFact(state, true)}`].filter(Boolean).join(' ');
}
