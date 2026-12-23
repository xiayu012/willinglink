// 小区里有几户一直不交会费，协会不管；或者一部分人只交会费、不交某一笔摊派，说章程不许涨
// （读帖 2026-12-23，r/fuckHOA u9fidx：会费七百一年，章程写着会费永不能涨，泳池靠每年投票的摊派付；几户什么都不交，几户跟着一位退休律师只交会费。
//  每年大会吵一次，然后什么都没发生。同类：1cerjg5 十二户欠出一万七，会长一年没告诉别的董事；e66ui3、1683d57、154b183、1xg0qer）。
// 站两边想：交钱的人替别人多付；不交的人里，有的是没钱，有的是真有道理（这笔摊派也许真没按章程来）。所以不要求“去追那几户”，
// 要的是一套对每一户都一样的办法，和把有争议的那一笔弄清楚：拿得出条文和票数就照收，拿不出就交给全体业主重新表决。
//  - 只要总数，不要名字。谁欠多少在小区里传开，既伤人，也会给董事会惹事。
//  - 不写“拖久了就不用还”或“一定还得还”：旧账多久收不回来各州不一样，没有逐州查，信里只请董事会问协会的律师。
//  - 开会时不点名，给他一段两分钟念得完的话，念完交给秘书留底（他第二天就开大会）。
// 董事会那一侧：先让董事们定下同一套办法，再写给每一户。欠费的那一户怎么写、州里规定的寄法，在 board-dues-notice。
// 算完：总数告诉了大家，每一户收到同样的通知和分期的机会，有争议的那笔有了条文或者新的表决，泳池的保险和钱都有着落。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;
const GRACE = 30;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };
const the = (/** @type {string} */ x) => (/^(the|a|an|our|this|that|these|those|its|their|any)\b/i.test(x) ? x.replace(/^[A-Z]/, (c) => c.toLowerCase()) : `the ${x}`);

/** @typedef {{ known?: string, charge?: string, reason?: string, overspend?: string, place?: string, meeting?: string, mine?: boolean, until?: string, contact?: string, hoaName?: string, name?: string, home?: string, role?: string, today?: string }} Dues */
const sign = (/** @type {Dues} */ a) => { const x = [a.name, a.role, a.home, a.hoaName && a.role ? a.hoaName : ''].map(t).filter(Boolean); return x.length ? ['', ...x] : []; };
const num = (/** @type {string[]} */ xs) => xs.map((x, i) => `${i + 1}. ${x}`);
const board = (/** @type {Dues} */ a) => `To the Board of Directors${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`;

const settle = (/** @type {Dues} */ a) => {
  const c = t(a.charge);
  if (!c && !t(a.reason)) return [];
  const it = c ? the(c) : 'the charge that some owners dispute';
  return [
    `Show every owner the provision that allows ${it}, how many votes it needed, and the date and count of the vote that approved it.`,
    `If the documents do not clearly allow ${it}, put it right with a proper vote of all owners, or a vote to amend the documents, instead of arguing about it each year. Until that is settled, treat every home that has not paid it the same way.`,
  ];
};

/** 业主写给董事会。 @param {Dues} a */
export function duesForAllLetter(a) {
  const due = human(addDays(a.today || fineToday(), DAYS));
  const asks = [
    'How many homes are behind, how much is owed in total, and what year the oldest amount is from. Numbers only: please do not give anyone\'s name or address.',
    'What our documents say happens when a home does not pay, which of those steps were taken, and whether they were the same for every home.',
    'How much of this year\'s budget is being covered by the homes that do pay.',
    'Whether any of the old amounts are becoming too late to collect. That depends on the state and on our documents, so please ask the association\'s attorney and share the short answer.',
    ...settle(a),
    ...(t(a.overspend) ? [`One more point about the money: ${sentence(a.overspend)} Please tell us who approved it, under which provision, and how it will be paid if some homes keep not paying.`] : []),
    ...(t(a.place) ? [`For ${the(t(a.place))}: the date the association's liability policy runs to and its limit for one injury. A serious injury above that limit could be billed to all of us.`] : []),
  ];
  return [
    board(a), '',
    `${a.mine ? 'I pay my dues. ' : ''}I am not asking the board to single out any neighbor. I am asking for one plan for unpaid dues that treats every home the same.`,
    ...(t(a.known) ? ['', `What I have been told: ${sentence(a.known)} If that is wrong, please correct me.`] : []),
    ...(t(a.reason) ? ['', `Some owners say they have a reason: ${sentence(a.reason)} They may be right or wrong. Leaving the question open costs all of us.`] : []),
    '', `Please answer these in writing to all owners by ${due}${t(a.meeting) ? `, and take up as many as you can at the owners' meeting (${t(a.meeting)})` : ''}:`,
    ...num(asks),
    '', 'Then please adopt one written plan and send it to every home: a last date to pay or to agree on monthly payments, a way to say in writing that a charge is wrong and get an answer, and after that date the same steps on the same days for everyone, directors included.',
    '', `If I have no answer by ${due}, I will ask to see the budget, the total of unpaid dues and the minutes that approved these charges, and I will ask other owners to sign this request so that it goes on the agenda of the next meeting.`,
    '', 'Please reply to this email.',
    ...sign(a),
  ].join('\n');
}

/** 开会时念的，念完交给秘书。 @param {Dues} a */
export function duesMeetingWords(a) {
  const c = t(a.charge);
  return [
    `My name is ${t(a.name) || '(say your name)'}. I will be brief, and I will not name anyone.`,
    '', 'I have heard that some homes do not pay their dues. I do not know the reasons, and some of them may be good ones. If it is so, the homes that pay cover the difference, and we should settle it once instead of arguing about it.',
    ...(c || t(a.reason) ? ['', `Some owners also dispute ${c ? the(c) : 'one of the charges'}. That is a question about our documents, and it can be answered: the provision, the number of votes it needed, and the count.`] : []),
    '', 'I ask the board for three things.',
    'First, tell us today how many homes are behind and the total. No names.',
    `Second, ${c || t(a.reason) ? 'show us the provision and the vote for that charge, and if they are not there, put it to a proper vote of all owners' : 'tell us what our documents say happens when a home does not pay, and whether that was done'}.`,
    `Third, within ${GRACE} days, send every home the same plan: a date to pay or set up monthly payments, and the same steps for everyone after that.`,
    '', 'Please write this request and the board\'s answer in the minutes. I have a copy for the secretary.',
  ].join('\n');
}

/** 请邻居一起签的几条。 @param {Dues} a */
export function duesJointItems(a) {
  return [
    'Tell all owners how many homes are behind and the total owed, without names',
    'Adopt one written plan for unpaid dues that treats every home the same, with a chance to pay monthly',
    ...(t(a.charge) || t(a.reason) ? [`Show the provision and the vote behind ${t(a.charge) ? the(t(a.charge)) : 'the disputed charge'}, or put it to a proper vote of all owners`] : []),
    'Put this on the agenda of the next meeting and record the answer in the minutes',
  ];
}

const last = (/** @type {Dues} */ a) => t(a.until) || human(addDays(a.today || fineToday(), GRACE));

/** 董事写给别的董事：一次表决定下同一套办法。 @param {Dues} a */
export function duesPlanMotion(a) {
  const c = t(a.charge);
  return [
    board(a), '',
    'Some homes are behind and we have no common way of handling it. If we press one home and let another go, both will have a fair complaint. I propose that we vote on one plan for every home, our own included.',
    ...(t(a.known) ? ['', `What we know now: ${sentence(a.known)}`] : []),
    '', 'Proposed decision:',
    ...num([
      'Within 7 days the treasurer gives the board the balance of each home that is behind, what it is made of, and the date of the oldest amount. Balances of single homes stay inside the board. Owners are told the number of homes and the total.',
      `The attached letter goes to every home. Until ${last(a)}, any home that is behind can pay, agree on monthly payments, or tell us in writing what is wrong with the amount.`,
      'After that date every open account gets the same steps on the same days: a reminder, then a formal notice with the wording and mailing our state requires. A lien, a lawyer or a collector needs a separate board vote for that account, recorded in the minutes.',
      'We ask the association\'s attorney whether any old amounts are too late to collect, and whether our past silence matters under our documents, before we claim them.',
      ...(c || t(a.reason) ? [`For ${c ? the(c) : 'the disputed charge'}${t(a.reason) ? ` (the objection: ${t(a.reason)})` : ''}: we find the provision, the votes it needed and the count. If they hold up, we send them to every owner. If they do not, we put it to a proper vote of all owners and do not press anyone for it until then.`] : []),
      ...(t(a.overspend) ? [`We settle how this is paid for: ${sentence(a.overspend)}`] : []),
      ...(t(a.place) ? [`We confirm that the liability policy that covers ${the(t(a.place))} is paid and in force, and tell owners its limit.`] : []),
    ]),
    '', `Please put this to a vote at our next board meeting${t(a.meeting) ? ` (${t(a.meeting)})` : ''} and record it in the minutes. If you would change a step, please write which one and what you would put in its place.`,
    ...sign(a),
  ].join('\n');
}

/** 董事会写给每一户。 @param {Dues} a */
export function duesPlanNotice(a) {
  const c = t(a.charge);
  const how = t(a.contact) ? ` at ${t(a.contact)}` : '';
  return [
    `To every owner${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`, '',
    'This letter goes to every home. If you are paid up, thank you, and there is nothing you need to do.',
    '', 'Some homes are behind on their dues. We have not handled this the same way for everyone, and the homes that pay have been covering the difference. From now on one plan applies to every home, board members included.',
    '', `If you are behind, please do one of these by ${last(a)}:`,
    ...num([
      'Pay the balance. If you do not know it, write to us and we will send you what it is made of.',
      'If paying at once is hard, tell us what you can pay each month. We will put a payment plan in writing.',
      'If you think an amount is wrong, tell us which one and why. We will answer you in writing before we do anything more about it.',
    ]),
    '', 'After that date the same reminders go out on the same days to every home with an open balance. We will not publish names. We will tell owners how many homes are behind and the total.',
    ...(c || t(a.reason) ? ['', `We know that some owners dispute ${c ? the(c) : 'one of the charges'}. We are checking the provision and the vote behind it and will send every owner what we find. If it needs a new vote, every home will get one. Until then we will not press anyone for that charge.`] : []),
    '', `Please write to us${how || ' by replying to this email'}.`,
    ...sign(a),
  ].join('\n');
}

const WHO = '(?:houses?|homes?|homeowners?|owners?|neighbou?rs?|people|units?|residents?|members?|folks|families)';
const NOPAY = "(?:(?:straight up |just |simply |flat out )?refus(?:e|es|ing) to pay|(?:do not|don'?t|have not|haven'?t|are not|aren'?t|never|not)(?: been)? pay(?:ing)?\\b|(?:never|haven'?t|have not) paid|(?:are |is |seriously |severely )*(?:delinquent|behind on)|owe (?:dues|months|years))";
const MANY = new RegExp(`\\b(?:some|several|a few|a couple(?: of)?|two|three|four|five|six|seven|eight|nine|ten|\\d+%?(?: of)?|many|a lot of|half(?: of)?|a (?:small|large) (?:group|percent|percentage|number) of|other)\\b[^.!?\\n]{0,40}\\b${WHO}\\b[^.!?\\n]{0,50}\\b${NOPAY}[^.!?\\n]{0,60}`, 'i');
const DUES = /\b(dues|hoa fees?|assessments?|condo fees?|monthly fees?|maintenance fees?|the hoa)\b/i;
/** 好几户不交会费（不是他自己欠费，也不是在问某一户）。 */
export const manyUnpaid = (/** @type {string} */ said) => String(said || '').split(/(?<=[.!?])\s+|\n+/).some((x) => { const m = x.match(MANY); return !!m && DUES.test(x) && !/\b(?:I|we)(?:'m| am| are|'re)? (?:refus|behind|delinquent)/i.test(x) && !/\b(?:should|can|if|what if)\b[^.!?]{0,40}$/i.test(x.slice(0, m.index)); });
