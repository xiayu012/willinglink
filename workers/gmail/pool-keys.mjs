/* 不交钱的人拿着旧钥匙用泳池（2026-12-23，r/HOA 1lnss16，堪萨斯：两个协会共用一个泳池，钥匙归隔壁协会管；
 * 一户卖房搬走了钥匙还在手里，另有几户不交钱也在用。发帖的是这边的董事，想说服对方换电子门禁，对方说换锁芯要 5600 元，为几户人不值。）
 * 原来只能给自己的董事会写一份提案，里面还把换锁芯的报价写成了电子门禁的报价，回信期限落在开会之后。
 * 对方的话有道理：不知道有几户，谁也说不清值不值。而且只换锁不改交接，下一户搬走又带走一把。
 * 所以顺序是：先要回这一把、以后每次卖房都收钥匙、数一数有几户，这三步几乎不花钱；数字出来再拿三种价钱并排比，到会上表决。
 * 给搬走那家的信当成忘了还，不指责、不说非法闯入。还住在小区里却没交钱的人，能不能停用要看章程，这里不替协会说可以。不引法条。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 10;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const signed = (/** @type {string[]} */ ...who) => (who.some(Boolean) ? ['', ...who.filter(Boolean)] : []);

const PLACE = '(pool|gym|fitness (room|center)|clubhouse|tennis|courts?|dock|playground|amenit(y|ies))';
/** 说的是“搬走的、不交钱的人在用我们的泳池”。自己被停用、进不去的不算（那是 access-cutoff）。 */
export const outsidersUse = (/** @type {string} */ said) => new RegExp(`\\b${PLACE}\\b`, 'i').test(said) && /\b(keys?|fobs?|gate codes?|key ?cards?)\b/i.test(said)
  && /\b(non[- ]?pay\w+|(don'?t|do not|doesn'?t|not|never|without|aren'?t) pay(ing)?|non[- ]?residents?|former (owner|resident|neighbor|member)s?|(kept|retained|still (have|has)|never returned)( \w+){0,3} (keys?|fobs?)|cop(y|ied|ying) (the |their |our )?keys?)\b/i.test(said.replace(/\u2019/g, "'"))
  && !/\b(my|our) (key|fob|access)( \w+){0,3} (was|were|has been|is|got) (turned off|deactivated|cut|shut|suspended|disabled)\b/i.test(said);

/** @typedef {{ place?: string, keeper?: string, left?: string, others?: string, quote?: string, yearly?: string, idea?: string, meeting?: string, shared?: boolean, role?: string, hoaName?: string, name?: string, home?: string, today?: string }} Keys */

export function poolKeysLetter({ place = '', keeper = '', left = '', others = '', quote = '', yearly = '', idea = '', meeting = '', shared = false, role = '', hoaName = '', name = '', home = '', today = fineToday() } = /** @type {Keys} */ ({})) {
  const p = t(place) || 'the pool';
  const now = [
    ...(t(left) ? ['Ask the family that moved away for the key. A short note is ready to send with this letter.'] : ['Ask anyone who has sold and moved away to return the key.']),
    'From now on, collect the key at every sale. Whoever keeps the books asks the seller for it when the sale is reported, and gives it to the buyer.',
    'Count. Ask every home how many keys it holds, and compare the list with the homes that have paid. Then we will know if this is one family or twenty.',
    'For a home that is still in the community and has not paid, check the account and the governing documents before anyone is told to stay out.',
  ];
  const prices = [
    `New locks with the same kind of key: the written quote${t(quote) ? ` (the figure I was given: ${t(quote)})` : ''}, with the number of keys and locks it covers.`,
    'Fobs or a phone key: the equipment and installation, the yearly fee, and the price of one more fob. Ask whether the gate can lock and unlock itself on a schedule.',
    `Keeping the lock we have: what it costs now${t(yearly) ? ` (${t(yearly)})` : ''}, and new locks each time too many keys are missing.`,
  ];
  return [
    `To the board that runs ${p}${t(keeper) ? `, ${t(keeper)}` : ''}`,
    '',
    `${t(role) ? `I am writing as ${/^(a|an|the)\b/i.test(t(role)) ? '' : 'the '}${t(role)}${t(hoaName) ? ` of ${t(hoaName)}` : ''}. ` : ''}People who do not pay for ${p} are using it.${t(left) ? ` What we know: ${t(left)}.` : ''}${t(others) ? ` Also: ${t(others)}.` : ''}`,
    '',
    `You may be right that a new lock is not worth it for a few families. We do not know yet how many there are. I propose four steps that cost almost nothing, and then a decision with real numbers.`,
    '',
    'Now:',
    ...now.map((x, i) => `${i + 1}. ${x}`),
    '',
    'Then compare three written prices over five years:',
    ...prices.map((x) => `- ${x}`),
    'For each one, ask the same question: when the next family moves away with a key, what does it cost us to shut that key off?',
    ...(t(idea) ? ['', `What I would choose: ${t(idea)}. If the count or the prices show something better, I will support that.`] : []),
    '',
    `Please${t(meeting) ? `, at the meeting ${/^(on|this|next|at)\b/i.test(t(meeting)) ? '' : 'on '}${t(meeting)}` : ', at your next meeting'}:`,
    '1. Vote on the four steps, and name one person to do them.',
    '2. Set the date when the count and the three prices come back for a vote.',
    ...(shared ? ['3. Send both associations the agreement for sharing it, so that we know who decides and how a cost is split.'] : []),
    `${shared ? '4' : '3'}. Ask the insurer what it expects us to do about people who should not have a key.`,
    '',
    'I can help with the count. Please reply to this email.',
    ...signed(t(name), t(home)),
  ].join('\n');
}

/** 给搬走那家：当成忘了还。管泳池的董事会同意后再发。 */
export function returnKeyNote({ place = '', hoaName = '', name = '', today = fineToday() } = /** @type {Keys} */ ({})) {
  const p = t(place) || 'the pool';
  return [
    'Hello,',
    '',
    `We hope the new home is treating you well. We are going through the keys for ${p}, and yours is still on our list as not returned. This is easy to forget in a move.`,
    '',
    `The homes in the community pay for ${p}, so the key stays with the house you sold. Please return it by ${human(addDays(today, DAYS))}, and until then please do not use it to come in. Tell me what is easiest: I can pick it up, or you can mail it. If you made copies, please send those too.`,
    '',
    'If you gave the key to the buyer, or you believe you still have a right to use it, reply and tell me, and we will correct the list.',
    ...signed(t(name), t(hoaName)),
  ].join('\n');
}

export const poolKeysJointItems = (/** @type {{ place?: string, shared?: boolean }} */ { place = '', shared = false }) => [
  `Count the keys to ${t(place) || 'the pool'}: ask every home how many it holds, and compare with the homes that have paid.`,
  'Collect the key or fob at every sale, before the seller moves away.',
  'Bring three written prices to an open meeting (new locks, fobs, keeping what we have) and vote.',
  ...(shared ? ['Send the owners of both associations the agreement for sharing it: who decides, and how a cost is split.'] : []),
];
