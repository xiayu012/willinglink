// 给小区干活的人（常常自己也住这儿）拿不到钱，支票还退票
// （读帖 2026-12-23，r/HOA 1pgq6oc：伊利诺伊公寓，业主兼楼里的维修工，物业欠他近 4 个月、2000 多美元，两张支票都退票，园艺公司也没拿到钱；
//  楼里老人多，他想停工又怕没人扫雪，还想干脆不交会费抵账）。
// 站两边想：退票可能只是转账没到，也可能是协会的钱不在该在的地方。谁也不能只听物业说，董事会自己去问银行才知道，所以这是信里最要紧的一条。
//  - 会费和工钱是两笔账：他是业主，合同是他的公司签的。拿会费抵工钱，他会多出滞纳金和留置权，所以信里替他写明会费照交。
//  - 停工他有理由，但突然不扫雪会摔伤人：写明做到哪天为止，请董事会那天之前安排人。
//  - 滞纳金、退票罚金要看合同和各州的法，没查过，信里不写数字，只请对方补上银行收他的退票费。
// 证据在银行对账单上，只有董事会要得到；别的没拿到钱的承包商手里也有，所以第二封写给他们。
// 算完：欠款用银行本票或转账付清，董事会看过银行直接给的对账单，写明以后谁批付款；付不出来，就排进会议，全体业主知道账上还有多少。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 7;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const lines = (/** @type {unknown} */ x) => String(x ?? '').split(/\n+|\s*;\s*/).map(t).filter(Boolean);
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };

/** @typedef {{ work?: string, owed?: string, invoices?: string, bounced?: string, asked?: string, others?: string, essential?: string, until?: string, owner?: boolean, company?: string, hoaName?: string, name?: string, home?: string, today?: string }} Work */
const sign = (/** @type {Work} */ { name = '', company = '', home = '' }) => { const x = [name, company, home].map(t).filter(Boolean); return x.length ? ['', ...x] : []; };

/** 给每一位董事和物业。 @param {Work} a */
export function unpaidWorkLetter(a) {
  const due = human(addDays(a.today || fineToday(), DAYS));
  const list = lines(a.invoices);
  const bounced = t(a.bounced);
  const asks = [
    `Pay the past due invoices in full by cashier's check or bank transfer.${bounced ? ' Please also cover the fee my bank charged for the returned payments.' : ''}`,
    ...(bounced ? ['Tell me which account the returned checks were drawn on, the association\'s or the management company\'s, and why the bank returned them.'] : []),
    'Have a director get the balance and the last three months of statements for every association account directly from the bank, not through the management company.',
    `List every contractor who is unpaid and the date each will be paid.${t(a.others) ? ` As far as I know I am not the only one: ${t(a.others)}.` : ''}`,
    'Tell me who on the board approves and signs payments until this is cleared up.',
  ];
  return [
    `To every director and the manager${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`,
    '',
    `I have not been paid for work I did for the association${t(a.work) ? `: ${t(a.work)}` : ''}.${t(a.owed) ? ` The past due amount is ${t(a.owed)}.` : ''}`,
    ...(bounced ? [sentence(bounced)] : []),
    ...(sentence(a.asked) ? [sentence(a.asked)] : []),
    ...(list.length ? ['', 'Unpaid invoices:', ...list.map((x) => `- ${x}`)] : []),
    '',
    `Please do this by ${due}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    ...(bounced ? ['A returned check can be a simple mistake. It can also mean the association\'s money is not where it should be. Only the bank can tell the board which.', ''] : []),
    ...(t(a.essential)
      ? [`So that nobody gets hurt, I will keep doing this until ${t(a.until) || due}: ${t(a.essential)}. My other work stops now. After that date I stop until I am paid, so please have someone ready to take over that day.`]
      : [`I will stop work after ${t(a.until) || due} until I am paid. Please have someone ready to take over anything that affects safety, such as snow, ice and lighting.`]),
    ...(a.owner ? ['', 'I also own a home here. My assessments are a separate matter and I am paying them as usual.'] : []),
    '',
    `If this is not settled by ${due}, I will ask for it to be placed on the agenda of the next board meeting. I may also take the unpaid invoices to small claims court.`,
    '',
    'Please reply to this email.',
    ...sign(a),
  ].join('\n');
}

/** 给别的承包商：各自把欠款写给董事会，不猜原因。 @param {Work} a */
export function unpaidVendorNote(a) {
  return [
    'Hello,',
    '',
    `We both work for ${t(a.hoaName) || 'the same association'}. Some of my invoices there are past due, and I have written to every director.`,
    '',
    'Are you unpaid too? If so, please write to the board yourself, not only to the management company, with:',
    '1. Each unpaid invoice: the date, the amount and what it was for.',
    '2. Any check that was returned, and the name on the account it was drawn on.',
    '3. Whether you plan to stop work, and from which day.',
    '',
    'I do not know the reason for the delay. The board can find out from its bank, and it will act faster when it sees the whole list. If you tell me you have written, I will mention it to the directors.',
    ...sign(a),
  ].join('\n');
}
