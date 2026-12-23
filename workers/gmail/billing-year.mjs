// 协会把每户的缴费日统一改到一月，说以前交的其实是“上半年的钱”，于是已经付过的几个月要再付一次
// （读帖 2026-12-23，r/HOA 1pztt9d，佛州两百户：每户的年费从开发商卖房那天算起，账单上写着“今年六月到明年六月”）。
// 站两边想：协会统一日期很正常，账好记，对谁都公平；错的只是没把已经付到哪天算进去。所以信里不反对改日期，只要一张过渡账单：付到哪天，就从第二天算起。
// 证据多半在业主自己手里：账单上写的起止日期、过户结算单上的分摊、协会卖房时开的欠费说明（佛州的格式里就有“已付到哪天”这一栏，720.30851 和 718.116(8)）。
// 这是全小区的事，越晚到期的户亏得越多，所以请邻居各自报“账单写的付到哪天”，一起签。
// 差多少钱由代码按天算，不让 AI 估。算不出来就不写数字。
// 算完：董事会发一张表，每一户只付没付过的日子，以后都从同一天起算。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAY = 86400000;

/** 认得出的日期才算；只写了月份的，付到哪天按月底、从哪天起按月初。 @param {string} x @param {boolean} end */
function dayOf(x, end) {
  const s = t(x);
  const iso = s.match(/^(\d{4})-(\d\d)-(\d\d)$/);
  if (iso) return Date.UTC(+iso[1], +iso[2] - 1, +iso[3]);
  const m = s.match(/^([a-z]{3})[a-z]*\.?(?:\s+(\d{1,2})(?:st|nd|rd|th)?)?,?\s+(\d{4})$/i);
  const month = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
  if (!m || month < 0) return null;
  if (m[2]) return Date.UTC(+m[3], month, +m[2]);
  return end ? Date.UTC(+m[3], month + 1, 0) : Date.UTC(+m[3], month, 1);
}

/** @typedef {{ amount?: string, paidThrough?: string, newStart?: string, reason?: string, proof?: string, state?: string, condo?: boolean, hoaName?: string, name?: string, home?: string, today?: string }} Year */

/** 已经付过又被算进新一年的天数和钱；认不出日期或不重叠就是 null。 @param {Year} a */
export function overlap(a) {
  const paid = dayOf(a.paidThrough ?? '', true);
  const start = dayOf(a.newStart ?? '', false);
  if (paid === null || start === null || paid < start) return null;
  const next = new Date(start); next.setUTCFullYear(next.getUTCFullYear() + 1);
  const year = Math.round((next.getTime() - start) / DAY);
  const days = Math.round((paid - start) / DAY) + 1;
  if (days >= year) return null;
  const yearly = Number((t(a.amount).match(/\$?\s?([\d,]+(?:\.\d{1,2})?)/)?.[1] ?? '').replace(/,/g, ''));
  const money = (/** @type {number} */ n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const credit = Math.round(yearly * days / year * 100) / 100;
  const iso = (/** @type {number} */ d) => human(new Date(d).toISOString().slice(0, 10));
  return { days, year, from: iso(paid + DAY), to: iso(next.getTime() - DAY), start: iso(start), paid: iso(paid), ...(yearly > 0 ? { yearly: money(yearly), credit: money(credit), rest: money(yearly - credit) } : {}) };
}

const sign = (/** @type {Year} */ a) => { const x = [a.name, a.home].map(t).filter(Boolean); return x.length ? ['', ...x] : []; };
const num = (/** @type {string[]} */ xs) => xs.map((x, i) => `${i + 1}. ${x}`);
const florida = (/** @type {Year} */ a) => (a.state === 'Florida'
  ? `When a home is sold, the association's estoppel certificate has a line for the date through which the regular assessment is paid (Fla. Stat. ${a.condo ? '§718.116(8)' : '§720.30851'}). Please check the certificates issued here in the past five years and tell all owners what that line said.`
  : 'When homes here were sold, the association or its manager told the closing agent the date through which dues were paid. Please check those statements from the past five years and tell all owners what they said.');

/** 给董事会。 @param {Year} a */
export function billingYearLetter(a) {
  const o = overlap(a);
  const start = o ? o.start : t(a.newStart);
  return [
    `To the Board of Directors and the manager${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`, '',
    `One billing date for every home makes sense, and I am not against it.${start ? ` The new date is ${start}.` : ''} My concern is the change itself: it should not charge anyone again for time that is already paid.`,
    ...(t(a.paidThrough) ? ['', `My last payment covers my home through ${o ? o.paid : t(a.paidThrough)}.${t(a.proof) ? ` ${sentence(a.proof)}` : ''}`] : t(a.proof) ? ['', sentence(a.proof)] : []),
    ...(t(a.reason) ? ['', `The explanation owners were given: ${sentence(a.reason)} That does not match what I have. If the association has records that show it, please send them.`] : []),
    ...(o?.credit ? ['', `For my home, ${o.days} of the ${o.year} days in the new billing year are already paid. At ${o.yearly} a year that is ${o.credit}. The bill should cover ${o.from} to ${o.to}: ${o.rest}.`] : []),
    '', `Please do this before the new bills are due, and answer by ${human(addDays(a.today || fineToday(), DAYS))}:`,
    ...num([
      'Send every home one short bill for the change. It starts the day after that home\'s paid period ends and stops the day before the next common billing year. After that, every home pays for the same twelve months.',
      'Publish the list the bills are based on: paid through which date, days left, amount. Lot numbers are enough, no names.',
      florida(a),
      'If the board still believes that payments were for the time before the bill, send owners the provision in our documents, the past bills and the budgets that say so.',
      'Tell us when the board voted on this change, send the minutes, and put the short bill on the agenda of the next open meeting so that owners can speak first.',
      'Until this is settled, add no late fees, interest or collection for the days in dispute.',
    ]),
    '', `I will pay for every day that is not yet paid, on time.${o?.rest ? ` For the new year that is ${o.rest}.` : ''} Please reply to this email.`,
    ...sign(a),
  ].join('\n');
}

/** 给邻居：各自找出账单和过户结算单。 @param {Year} a */
export function billingYearNeighbors(a) {
  return [
    'Hello neighbors,', '',
    `The association is moving every home to one billing date${t(a.newStart) ? ` (${t(a.newStart)})` : ''}. That can be fine. The new bill may include months you have already paid for, and homes with a due date late in the year would pay the most twice.`,
    '', 'It takes five minutes to check:',
    ...num([
      'Find your last annual bill. Which dates does it say it covers?',
      'Find your closing statement if you bought here. Look for the line that divides the HOA dues between you and the seller. It shows which months the seller had already paid.',
      'Reply to me with your lot number and the date you are paid through. You do not need to send the papers.',
    ]),
    '', 'I am asking the board for one short bill for the change, from the day after your paid period ends. If you want the same, please sign the request with me. Please keep paying what you do owe, so nobody gets a late fee.',
    ...sign(a),
  ].join('\n');
}

/** 请邻居一起签的几条。 */
export const billingYearJoint = () => [
  'Move to one billing date with one short bill that starts the day after each home\'s paid period ends',
  'Publish the paid-through date used for each lot, without names',
  'Put the change on the agenda of an open meeting before the new bills are due, with no late fees until then',
];
