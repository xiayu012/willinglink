// 只有一部分人交、说好专门用在一件东西上的钱，后来花到别处去了
// （读帖 2026-12-23，r/HOA 1p9wnuo：科罗拉多 184 户公寓，59 户有车库。2011 年起只有这 59 户每月另交 20 美元，说好“只给车库用”；
//  后来董事会改了章程，把这笔钱并进总账，十多年收了约 20 万，车库一次没修，钱拿去修屋顶、刷墙；现在又说车库门要各家自己换）。
// 站两边想：并进总账如果是业主按规定投票、又登记了，协会花在屋顶上未必有错，早年账本在上一家物业手里也是真的难处。
//  所以信里不说“挪用”、不要退钱。真正绕不过去的一问是：既然是大家的钱，为什么只有这几户交；既然只有这几户交，为什么不先用在他们的东西上。
// 证据在谁手里：收支在协会和前后两家物业、银行、会计手里；“当初说好给什么用”和各家自己修过几次，在一起交钱的邻居手里，所以第二封写给他们。
// 算完：协会书面说清这件东西归谁修、每年收多少花多少剩多少，董事会开会表决“先用在它身上”或“停收”；要改章程的，每一户都收到、投过票。
// 法条：各州“限定共用部分的费用由用它的那几户分担”多半写着“以章程要求为限”，2026-12-23 查过库里的原文，帮不了这位业主多问出一句，所以不引；
//  只引已经查遍全美的那一条：章程修改要登记才生效（amendment-recorded.mjs）。
import { amendmentLawLine } from './amendment-recorded.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };
/** “the garages”“garages”“for garages”都收成 the garages。 */
const thing = (/** @type {unknown} */ x) => { const s = t(x).replace(/^for /i, '').replace(/^(?:our|my) /i, 'the '); return !s ? '' : /^(?:the|a|an|each|every)\b/i.test(s) ? s : `the ${s}`; };
const sign = (/** @type {string[]} */ ...x) => (x.filter(Boolean).length ? ['', ...x.filter(Boolean)] : []);

/** @param {{ item?: string, amount?: string, promise?: string, spent?: string, own?: string, changed?: boolean, condo?: boolean, state?: string, hoaName?: string, name?: string, home?: string, today?: string }} a */
export function purposeFeeLetter({ item = '', amount = '', promise = '', spent = '', own = '', changed = false, condo = false, state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, DAYS));
  const it = thing(item);
  const law = changed ? amendmentLawLine(state, condo) : '';
  const asks = [
    `The section of the recorded declaration that says who maintains, repairs and replaces ${it || 'what this fee is for'}, with its page.`,
    'The document that set up this fee, and the section that allows it to be charged to some homes and not others.',
    ...(changed ? ['The change that moved this fee into the general account: its wording, the number of owners who voted for it and the number required, and its recording date and number.'] : []),
    `For each year since the fee began: how much was collected, how much was spent on ${it || 'its purpose'}, how much was spent on anything else, and the balance. If a former manager kept the early years, please ask that company, the bank or the association's accountant for them, and tell me which years are still missing.`,
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am one of the owners who pay a separate fee${it ? ` for ${it}` : ' that only some homes pay'}${t(amount) ? `, ${t(amount)}` : ''}.`,
    ...[promise, spent].map(sentence).filter(Boolean),
    ...(t(own) ? [`Owners are now being told to pay for this themselves: ${t(own)}.`] : []),
    '',
    `Please send me, by ${due}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...(law ? ['', law] : []),
    '',
    'Please also put this on the agenda of the next open board meeting, for a vote on one of these:',
    `(a) this fee pays for ${it || 'its purpose'} first, in a separate account, with a plan for the work that is due; or`,
    `(b) the fee stops, and the owners who paid it are told what became of the balance.`,
    '',
    'If the board\'s view is that this is now general money, please explain in writing why only some homes pay it. If the answer is to change the declaration, please send the proposed wording to every owner and let them vote.',
    '',
    `If I have no written answer by ${due}, I will share this letter with the other owners who pay this fee and ask that we raise it together at the meeting.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** 给一起交这笔钱的邻居：当初说好给什么用、各家自己修过没有，只有他们知道。 @param {{ item?: string, amount?: string, own?: string, hoaName?: string, name?: string, home?: string }} a */
export function purposeFeeNeighbors({ item = '', amount = '', own = '', hoaName = '', name = '', home = '' }) {
  const it = thing(item);
  return [
    'Dear neighbors,',
    '',
    `You and I pay a separate fee${it ? ` for ${it}` : ''}${t(amount) ? `, ${t(amount)}` : ''}, that other homes${hoaName ? ` in ${hoaName}` : ''} do not pay.${t(own) ? ` We are now being told to pay for this ourselves: ${t(own)}.` : ''}`,
    '',
    `I have asked the board who is responsible for ${it || 'what the fee covers'}, what was collected and spent each year, and to vote on using the fee for it first or ending the fee.`,
    '',
    'Please reply with:',
    '1. The year you began paying this fee, and anything you were given about what it was for: a memo, a budget, closing papers.',
    `2. Any repair or replacement of ${it || 'it'} since then: the year, the cost, and whether you or the association paid.`,
    '3. What needs work at your home now.',
    '4. Which you prefer: the fee pays for this first; the fee stops and each owner pays for their own; or something else.',
    '',
    'I will share the totals, without names, with everyone who replies and with the board.',
    ...sign(name, home),
  ].join('\n');
}

/** 一起交钱的人可以联名提的几条。 @param {string} item */
export const purposeFeeJointItems = (item) => {
  const it = thing(item) || 'what it was set up for';
  return [
    `Show owners, year by year, what the separate fee for ${it} collected, what it was spent on, and the balance.`,
    `Show owners the recorded section that says who repairs and replaces ${it}.`,
    `Vote at an open meeting on using the fee for ${it} first, or ending it.`,
  ];
};
