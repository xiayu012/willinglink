// 卖房、贷款要 HOA 的文件和欠费结算单，对方拖着不给（2026-12-16，覆盖地图缺口二，约 113 个帖子直接是这件事：
// “HOA 不回贷款方”“买家联系不上 HOA 拿不到费用信息”“成交前要不要先留置”）。
// 只写 2026-12-16 读过原文的两个州：
//   加州 Civil Code §4525(a)（要给买家的文件清单）、§4530(a)(1)（书面要求后 10 天内提供，(a)(3) 不得以任何理由或条件扣住、只能收费）、
//   §4530(b)(2)（先给一份费用估价，用 §4528 的表）——leginfo.legislature.ca.gov。
//   德州 Property Code §207.003(a)（statutes.capitol.texas.gov，仅 property owners' association，不含公寓）：业主或其代理书面请求后第 10 个工作日前，
//   协会交出限制条款、章程和规则、以及 60 天内出具的 resale certificate；
//   伊利诺伊公寓 765 ILCS 605/22.1(b)（ilga.gov，修订前后两版都写）：主要负责人在书面请求后 10 个工作日内提供转售资料。
//   佛州非公寓 HOA Fla. Stat. §720.30851（leg.state.fl.us，2026-12-17 读）：业主或其代理书面或电子请求后 10 个工作日内必须出具 estoppel certificate，协会须在网站上指定接收请求的人或地址；
//   佛州公寓 Fla. Stat. §718.116(8)（flsenate.gov 2025 版）：业主或其代理、贷款方书面要求后 10 个工作日内出具 estoppel certificate，
//   逾期不得收费 (d)，善意依赖证书的人不必付证书以外的欠款 (c)，可以走简易程序强制并得律师费 (e)。
// 别的州一律不写条文号（没读过），信照样能用：写清成交日期，请对方在成交前给文件。信不留 [方括号]，没填的整句省掉。
import { coverAsks, coverLaw } from './insurance-lapse.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const DOCS = {
  governing: 'the governing documents (declaration or CC&Rs, bylaws and rules)',
  assessments: 'a written statement of the regular and special assessments, any unpaid assessments, fines, late charges, interest and collection costs on my account',
  budget: 'the current budget, the reserve study and the latest financial statements',
  violations: 'any notices of violation sent to me that are still unresolved',
  insurance: 'a summary of the association\'s insurance',
  minutes: 'the minutes of the regular board meetings for the past 12 months',
  lender: 'the completed lender or condo questionnaire attached to this email',
};

/** 工作日加法（周六周日不算；不考虑节假日）。 */
export function addBusinessDays(ymd, n) {
  let d = new Date(`${ymd}T12:00:00Z`);
  let left = n;
  while (left > 0) {
    d = new Date(d.getTime() + 86400000);
    const w = d.getUTCDay();
    if (w !== 0 && w !== 6) left--;
  }
  return d.toISOString().slice(0, 10);
}

const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

// 贷款被协会卡住（2026-12-18，整堆读完 35 帖：储备金太低、欠费户多、保险按实际价值赔、在打官司、不填问卷、FHA 过期）。
// 这些是整个协会的问题：一户贷不了，别人卖房、再融资一样被卡，所以信同时给董事会和全体业主，回复全部由我们计数。
export const REFUSALS = {
  reserves: ['Reserves too low', 'the reserve funds are too low', 'the current reserve balance, the share of the budget going to reserves, and what the board will do to raise it'],
  delinquency: ['Too many owners behind on dues', 'too many units are behind on their assessments', 'the number of units more than 60 days behind and the plan to collect'],
  insurance: ['Master insurance not enough', 'the master insurance policy does not meet the requirement', 'the master policy declarations page, and a quote for the coverage the lender requires'],
  lawsuit: ['The association is in a lawsuit', 'of pending litigation involving the association', 'a written summary of the litigation, its status and the insurance covering it, for the lender'],
  questionnaire: ['Lender questionnaire not filled in', "the lender's questionnaire has not been completed", "the completed lender questionnaire"],
  // 读帖 2026-12-19：上了房利美、房地美的不可贷名单，协会知道却不说（16as1uz、1ny4azk 几户都丢了合同、1gbmlyy；180wgow 城市检查违规没修；1llvkph 结构维修）。
  repairs: ['Open repairs or city violations', 'of open repairs or safety violations in the building', 'the list of open repairs and violations, any city or engineer notices behind them, and the schedule for fixing each one'],
  list: ['The building is on a list lenders will not finance, and nobody says why', 'the association is on a list of projects that some lenders will not finance, and owners have not been told the reason', 'when the association learned of this, the reason it was given, and the notices or questionnaire answers behind it'],
  fha: ['FHA approval lapsed', 'the condominium is not currently FHA approved', 'the status of FHA approval and whether the association will apply to renew it'],
};

/** 总保险哪里不够，知道才选。 */
export const COVER_PROBLEMS = {
  cashvalue: 'It pays only actual cash value (a depreciated amount), not replacement cost',
  lapsed: 'It lapsed or was cancelled for a time',
  both: 'Both: it lapsed for a time, and now pays only actual cash value',
};

export function blockedLoanLetter({ refused = 'reserves', state = '', cover = '', property = '', closingDate = '', buyerName = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const [, why, need] = REFUSALS[/** @type {keyof typeof REFUSALS} */ (refused)] ?? REFUSALS.reserves;
  const due = addDays(today, 7);
  // 总保险不够（2026-12-23，1hq3vh6）：光要一份报价走不到底，缺的是经纪写明差什么、哪天能换；断过保的话每一户都该知道。
  const short = refused === 'insurance';
  const gap = { gone: cover === 'lapsed' || cover === 'both', reduced: cover === 'cashvalue' || cover === 'both' };
  const asks = [
    `${need[0].toUpperCase()}${need.slice(1)}.`,
    ...(short ? [...coverAsks({ ...gap, agenda: false }), 'Your permission for the insurance agent to answer lenders for homes here directly.'] : []),
    'The date of the board meeting where this will be taken up. Please put it on the agenda.',
    ...(refused === 'list' || refused === 'repairs' ? ['Who at the association is working with the lender on this, and what will be done by what date.'] : []),
  ];
  const law = short ? coverLaw(state, gap) : [];
  return [
    hoaName ? `To the Board of Directors, the manager and the owners of ${hoaName}` : 'To the Board of Directors, the manager and the owners',
    '',
    // 卖房和再贷款走同一封信（2026-12-24 读帖 1j4a6df：再贷款的业主照发，信里说他在卖房，是假话）。
    // 只有填了买家名字才能确定是卖房；其余一律写“这套房的贷款”，两种人说的都是实话。
    `${t(buyerName) ? `The loan for the sale of my home${property ? ` at ${t(property)}` : ''} to ${t(buyerName)} has been refused` : `A lender has refused a loan on my home${property ? ` at ${t(property)}` : ''}`} because ${why}.${closingDate ? ` Closing is scheduled for ${t(closingDate)}.` : ''}`,
    'This is not only about my home. A lender looking at any other home here will look at the same association, so it affects anyone who wants to sell or refinance.',
    '',
    `To the board and manager, please send by ${due}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...(law.length ? ['', ...law] : []),
    // 房利美 Selling Guide B7-3-06（2026-02-07 版页面，2026-12-24 经网页工具读）：洪水区里连体公寓单元要有整栋洪水总保单，有例外（二到四户的项目、独立屋式公寓等）。不是州法。
    ...(short ? ['', 'If flood insurance is what is missing and the building is in a Special Flood Hazard Area: the Fannie Mae Selling Guide, B7-3-06, has the lender verify that a condominium association keeps a master flood policy for attached units. It makes exceptions, for example for two- to four-unit projects, and it applies to loans meant for Fannie Mae.'] : []),
    '',
    'To my neighbors: if you may sell or refinance, or this has already happened to you, please press Reply all and say so.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}

export function resaleDocsLetter({ state = '', condo = false, docs = ['governing', 'assessments'], property = '', closingDate = '', buyerName = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const ca = state === 'California';
  const flCondo = state === 'Florida' && condo;
  const flHoa = state === 'Florida' && !condo;
  const txPoa = state === 'Texas' && !condo;
  const ilCondo = state === 'Illinois' && condo;
  const due = ca ? addDays(today, 10) : flCondo || flHoa || txPoa || ilCondo ? addBusinessDays(today, 10) : addDays(today, 10);
  const list = docs.filter((k) => DOCS[k]);
  const lines = flCondo || flHoa
    ? [`an estoppel certificate for my ${flHoa ? 'parcel' : 'unit'}`, ...list.filter((k) => k !== 'assessments').map((k) => DOCS[k])]
    : txPoa
      ? ['a resale certificate prepared within the last 60 days', ...list.filter((k) => k !== 'governing' && k !== 'assessments').map((k) => DOCS[k]), 'the restrictions, the bylaws and the rules of the association']
      : list.map((k) => DOCS[k]);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am selling my home${property ? ` at ${t(property)}` : ''}${buyerName ? ` to ${t(buyerName)}` : ''}.${closingDate ? ` Closing is scheduled for ${t(closingDate)}, so I need these before then.` : ''}`,
    '',
    'Please send me:',
    ...lines.map((l, i) => `${i + 1}. ${l}`),
    '',
    `Please send them by ${due}.`,
    ...(ca ? [
      'Under California Civil Code §4530(a), the association must provide the requested documents within 10 days of delivery of a written request, and under §4530(a)(3) delivery may not be withheld for any reason or conditioned on anything except payment of the authorized fee. Please also send the written estimate of fees required by §4530(b)(2).',
    ] : []),
    ...(flHoa ? [
      'Under Fla. Stat. §720.30851, the association must issue the estoppel certificate within 10 business days after a written or electronic request from the parcel owner or the owner\'s designee, and must designate on its website a person or entity with a street or email address to receive such requests.',
    ] : []),
    ...(flCondo ? [
      'Under Fla. Stat. §718.116(8), the association must issue the estoppel certificate within 10 business days after a written request from the unit owner or the owner\'s designee, and if it does not, no fee may be charged for it.',
    ] : []),
    ...(txPoa ? [
      'Under Texas Property Code §207.003(a), the property owners\' association must deliver the restrictions, the bylaws and rules, and a resale certificate not later than the 10th business day after a written request from an owner or the owner\'s agent.',
    ] : []),
    ...(ilCondo ? [
      'Under 765 ILCS 605/22.1(b), the principal officer of the association must furnish this resale information within 10 business days of a written request.',
    ] : []),
    '',
    'If any fee applies, please tell me the amount in writing first. Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
