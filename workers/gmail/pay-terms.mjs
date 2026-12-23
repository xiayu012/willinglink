/* 交费日提前、迟一天就收滞纳金（2026-12-23，r/HOA 1mq4xyu：北卡 139 户，每月 75 元草坪费，一直是 30 号交，忽然改 25 号，过了就罚 15 元）。
 * 站上原来写两封给同一个董事会：一封要过去 24 个月的账、请退滞纳金（可他还没被收过），一封问“投了几票、登记了没有”。两封都没要那件能了结的东西：
 * 每一户收到一份说清楚的交费通知。交费日不是投票定的规矩，常是董事会就能定，所以不问票数，问的是章程哪一节、哪次会定的。
 * 不断言改日期违法，也不教人扣着不交：钱照交，争的只是日期和滞纳金从哪天起。
 * 州法只引 late-fee-limits.mjs 里读过的那一句，它是上限，不是说这笔一定违法（北卡 15 元就在上限内）。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { lateFeeRule } from './late-fee-limits.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x || '').trim().replace(/[.\s]+$/, '');
const MONEY = /\b(dues|assessments?|payments?|fees?|\$\s?\d)/i;
const TERMS = /\b(due (date|on|by|the)|late (fees?|charges?)|grace period)\b/i;
const CHANGED = /\b(chang\w+|mov(ed|ing)|new|now|always been|used to|no (advance )?notice|instead of|no longer|starting|earlier)\b/i;

/** 说的是“哪天交、迟几天算迟”改了。涨会费不算：那是预算的事。 */
export const payTerms = (/** @type {string} */ text) => MONEY.test(text) && TERMS.test(text) && CHANGED.test(text)
  && !/\b(rais(ed|ing)|increas(ed?|ing)|went up|going up)\b/i.test(text);
/** 本人已经被收了滞纳金：那要查自己的账。 */
export const feeOnMyAccount = (/** @type {string} */ text) => /\b(charged|billed|hit|fined|sent) (me|us)\b|\b(I|we)( was| were| got| have been|['’]ve been| am being| are being) (charged|billed|fined|hit)\b|\b(on|to) (my|our) (account|statement|ledger|bill)\b|\bmy (balance|statement|ledger|account)\b/i.test(text);

export function payTermsLetter({ rule = '', facts = '', adoptedOn = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const law = lateFeeRule(state, condo ? 'condo' : 'hoa');
  return [
    `To the Board of Directors and the manager${hoaName ? `, ${t(hoaName)}` : ''}`,
    '',
    `I am writing about a change in when our payment is due: ${t(rule) || 'the new due date and late fee'}.${adoptedOn ? ` I understand that was around ${t(adoptedOn)}.` : ''}`,
    ...(t(facts) ? [`${t(facts)}.`] : []),
    'I will keep paying in full. My question is only the date, and when a payment counts as late.',
    '',
    `Please, by ${human(addDays(today, DAYS))}:`,
    '1. Tell me which section of the declaration or bylaws sets the due date and says when a late fee may start, and at which meeting the board made this change.',
    '2. If those documents give owners more time than the notice does, go by the documents.',
    '3. Keep the earlier due date until every home has had written notice of a new one.',
    '4. Send every home one corrected notice: the amount, the due date, the last day to pay without a late fee, the amount of the late fee, and at least one way to pay that costs nothing extra.',
    '5. Take back any late fee charged to any home under the change before that notice went out.',
    ...(law && !(law.from && today < law.from) ? ['', `The new notice also has to fit state law. ${law.letter}`] : []),
    '',
    'Owners will pay on time more easily when everyone has the same clear date. Please reply to this email.',
    ...([name, home].some(Boolean) ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
/** 每一户都要按这个日子交钱，所以邻居可以一起签。 */
export const payTermsJointItems = [
  'Show owners the section of the declaration or bylaws that sets the due date and says when a late fee may start.',
  'Keep the earlier due date until every home has had written notice of a new one.',
  'Send every home one corrected notice with the amount, the due date, the last day to pay without a late fee, and the amount of that fee.',
  'Take back any late fee charged to any home before that notice went out.',
];
export const PAY_TERMS_STEPS = [
  { title: 'Pay on time while you ask', text: 'Pay the full amount by the earlier of the two dates, in a way you can prove. Then no late fee can land on you while this is open, and the letter stays about the date.' },
  { title: 'Send the letter to the board', text: 'It asks which section sets the date, and for one corrected notice to every home. If the documents allow a later date, the board can fix this with one email.' },
  { title: 'Let the other homes sign', text: 'The change reaches everyone who pays, so use the button under the letter. One request from many homes saves the board from answering the same question again and again.' },
  { title: 'If a late fee does reach your account', text: 'Use Dispute an HOA bill: it asks for the charge to be taken off and compares it with your state\'s limit.' },
];
