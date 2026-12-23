// 管理公司不作为、乱收费、想换掉（2026-12-16，jimmy 纠正：业主能逼董事会，董事会就能管管理公司，杠杆不弱）。
// 业主不能直接炒管理公司（那是董事会的权力），业主的杠杆在：看合同、看钱、看披露、把续约/更换排上董事会议程；再往上是已有的“召开特别会议/罢免董事”。
// 只写 2026-12-16 读过原文的加州 Civil Code：
//   §5200(a)(4) 已签署的合同、(a)(10) 支票登记簿、(b) 增强记录（发票、收据、已兑现支票、存款或支出摊派款的银行账户对账单、协会信用卡对账单）
//   均属业主可查阅的协会记录（SB 410，2026-01-01 起）；
//   佛州公寓 Fla. Stat. §718.111(12)(a)9（管理合同）、(a)11（含银行对账单的会计记录）、(12)(c)（leg.state.fl.us，业主书面请求后 10 个工作日内提供；逾期推定协会故意违规）；
//   伊利诺伊公寓 765 ILCS 605/19(a)(6)(9)、(b)（ilga.gov）：现行合同和近 11 个财年含逐项收支的账簿记录，业主书面具体请求后 10 个工作日内不提供即视为拒绝，胜诉业主可向协会追偿律师费；
//   华盛顿 RCW 64.90.495(1)(a)(i)、(2)（app.leg.wa.gov；仅适用于受 64.90 章管辖的社区）：预算、详细收支记录、近 7 年的合同，业主 10 天通知后可查，最晚 21 天（除非法院许可更久）；
//   马萨诸塞公寓 M.G.L. c.183A §10(c)（malegislature.gov）：收支、发票、银行对账单、准备金账户记录由管理人保管，业主可在营业时间合理查阅并复印；管理合同终止时管理人要把全部账簿、记录、资金和账户交给业主组织，记录保留至少 7 年；
//   德州 Property Code §209.005(c)(e)(f)（statutes.capitol.texas.gov，适用于 property owners' association，不含公寓）：账簿和财务记录业主可查可复印；请求须“用挂号信寄到管理证书（management certificate）上的地址”、写明具体记录并选择先查看还是直接寄副本；协会须在收到后第 10 个工作日内寄出或通知查看日期，办不到要书面说明并给出日期；
//   佛州非公寓 HOA Fla. Stat. §720.303(5)（leg.state.fl.us）：官方记录含全部合同（含管理合同）、保险单、含逐项收支的财务和会计记录；业主书面请求后 10 个工作日内提供查阅或复印；
//   §5375 管理公司在签约前至少要向董事会提交书面披露：所有人、执照、证书、持有利益的关联企业、以及是否从提供转让文件的第三方收推荐费。
// 别的州一律不写条文号（没读过）：信只要求合同、费用明细、银行对账单、续约日期并排议程。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { RECORDS_WA, RECORDS_CA } from './law-notes.mjs';
import { addBusinessDays } from './resale-docs.mjs';

export const MGMT_DAYS = 14;
export const MGMT_PROBLEMS = {
  silent: 'The manager does not answer owners',
  maintenance: 'Maintenance and repairs are not getting done',
  fees: 'The manager charges extra fees I do not understand',
  money: 'I worry about how the manager handles the money',
  replace: 'I want the board to consider replacing the manager',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function managementCompanyLetter({ problems = /** @type {string[]} */ ([]), company = '', renewal = '', story = '', asks: more = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, MGMT_DAYS);
  const ca = state === 'California';
  const flCondo = state === 'Florida' && condo;
  const ilCondo = state === 'Illinois' && condo;
  const wa = state === 'Washington';
  const flHoa = state === 'Florida' && !condo;
  const txPoa = state === 'Texas' && !condo;
  const maCondo = state === 'Massachusetts' && condo;
  const has = (k) => problems.includes(k);
  const co = company ? t(company) : 'the management company';
  const raised = [
    has('silent') && 'owners do not get answers',
    has('maintenance') && 'maintenance and repairs are not being done',
    has('fees') && 'extra fees are being charged',
    has('money') && 'I do not know how the money is handled',
  ].filter(Boolean);
  // 他自己的经过和诉求由 AI 用他说过的事实写（2026-12-22：原来没有地方放，AI 只好塞进“合同何时到期”那一格）。
  const own = String(story || '').trim();
  const extra = String(more || '').split(/\s*;\s*/).map(t).filter(Boolean).map((x) => `${x[0].toUpperCase()}${x.slice(1)}.`);
  const asks = [
    `A copy of the management agreement with ${co}, including its duties, fees, term and how it can be ended.`,
    'A list of every fee the association paid the manager in the last 12 months, including extra charges, and what each was for.',
    ...(has('money') || ca || flCondo || ilCondo || wa || maCondo || txPoa || flHoa ? ['The association\'s bank account statements, check register and credit card statements for the last 12 months.'] : []),
    ...(has('maintenance') ? ['The list of open maintenance and repair requests, with who is responsible for each and the date it is expected to be done.'] : []),
    ...(ca ? [`The written disclosure that ${co} gave the board before signing, covering its owners, licenses, related businesses and any referral fee it receives.`] : []),
    `The date the agreement ends or renews${renewal ? `. I understand that is ${t(renewal)}` : ''}, and who on the board supervises the manager.`,
    has('replace') ? 'To put the performance of the manager and whether to renew or replace it on the agenda of the next board meeting, and tell me the date.' : 'To put the performance of the manager on the agenda of the next board meeting, and tell me the date.',
    ...extra,
  ];
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    own ? `I am writing about ${co}. ${own}${/[.!?]$/.test(own) ? '' : '.'}` : raised.length ? `I am writing about ${co}. ${raised[0][0].toUpperCase() + raised[0].slice(1)}${raised.length > 1 ? `, and ${raised.slice(1).join(', and ')}` : ''}.` : `I am writing about ${co}.`,
    ...(ca ? [
      '',
      RECORDS_CA,
    ] : []),
    ...(ilCondo ? [
      '',
      'Under 765 ILCS 605/19(a)(6) and (9) and (b), the contracts in effect and the books and records, including itemized records of all receipts, expenditures and accounts, are records a member may inspect and copy on written request, and the law treats a failure to make them available within 10 business days as a denial. A member who prevails in an enforcement action recovers reasonable attorney\'s fees and costs from the association.',
    ] : []),
    ...(maCondo ? [
      '',
      'Under M.G.L. c. 183A, §10(c), the financial records of a condominium, including records of all receipts and expenditures, invoices and vouchers, receivables, reserve fund records and the related bank statements, must be kept up to date in Massachusetts and be available for reasonable inspection and photocopying by any unit owner during regular business hours.',
    ] : []),
    ...(txPoa ? [
      '',
      'Under Texas Property Code §209.005(c), (e) and (f), a property owners\' association must make its books and records, including financial records, available to an owner, and must send copies or notice of inspection dates on or before the 10th business day after it receives a written request; if it cannot, it must tell me in writing the date by which it will. Please send me copies of the records listed below.',
    ] : []),
    ...(flHoa ? [
      '',
      'Under Fla. Stat. §720.303(5), the official records of the association, including every contract such as the management agreement and the financial and accounting records with itemized receipts and expenditures, must be made available to a parcel owner for inspection or copying within 10 business days after a written request.',
      'Under §720.303(5)(b) and (c), if access is not provided within 10 business days after receipt of a written request submitted by certified mail, return receipt requested, the association is presumed to have willfully failed to comply, and a member denied access is entitled to actual damages or to minimum damages of $50 per calendar day for up to 10 days, counted from the 11th business day after receipt.',
    ] : []),
    ...(wa ? [
      '',
      RECORDS_WA,
    ] : []),
    ...(flCondo ? [
      '',
      'Under Fla. Stat. §718.111(12)(a)9 and 11, the management agreement and the accounting records, including bank statements, are official records of the association, and under §718.111(12)(c) they must be made available within 10 working days after a written request; if they are not, the law presumes the failure is willful. A unit owner denied access is entitled to actual damages or to minimum damages of $50 per calendar day for up to 10 days, beginning on the 11th working day after receipt of the written request, and a person who prevails in an enforcement action may recover reasonable attorney fees from the person in control of the records who knowingly denied access.',
    ] : []),
    '',
    `Please send me, by ${flCondo || ilCondo || txPoa || flHoa ? addBusinessDays(today, 10) : wa ? addDays(today, 10) : due}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    // 2026-12-18 jimmy：信里写明后果。换不换管理公司是全体业主的事。
    'If I do not have these by that date, I will share this letter with the other owners and collect signatures to put the management agreement before a special meeting.',
    '',
    'The board directs the manager, so I am asking the board to answer. Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}

/** 请邻居一起签的要求（2026-12-23，r/HOA 1vnmxt9）。物业听董事会的，董事会看有多少户在意，所以人数就是分量。
 * 只写请求，不写对物业的指责：签的人不用为别人的说法负责。续约前先看到期日和通知期，过了通知期就又绑一年。
 * @param {{ company?: string, renewal?: string }} a @returns {string[]} */
export function managementJointItems({ company = '', renewal = '' }) {
  const co = company ? t(company) : 'the management company';
  return [
    `Tell every owner when the agreement with ${co} ends${renewal ? ` (we understand it is ${t(renewal)})` : ''} and the last day to give notice that it will not be renewed`,
    'Decide whether to renew or replace the manager by a recorded vote at an open meeting held before that day, with owners told the date and allowed to speak',
    'Get at least two written proposals from other managers before that vote, and share the prices and services with owners',
  ];
}
