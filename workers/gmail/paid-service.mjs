/* 会费里付了钱的日常服务没人做（2026-12-23，r/fuckHOA 153dcfd：连排屋会费包草坪养护，占全年会费约 23%；
 * 一位邻居说自己对化肥过敏，直接叫工人停了，附近几户整季只长三叶草，董事会和物业到开会才知道，答应写信说明也没写）。
 * 原来写成一封“请来维修”，问哪天修好、谁来修；可这不是坏了一样东西，是合同里的活被一个外人改了，修一次没有用。
 * 几方都要顾到：过敏的邻居有自己的难处，不该被骂，也不该由那个人替大家做主；工人只是听了现场的人；物业要知道合同里写了什么。
 * 所以问的是：合同写了什么、谁能给工人下指令、那一户附近怎么单独安排、漏掉的几次是补做还是退钱、以后谁去看。
 * 不说谁违约，不引法条，不要那位邻居的病历：董事会要不要证明由它自己定。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const SERVICE_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? (/[!?]$/.test(s) ? s : `${s}.`) : ''; };
const lines = (/** @type {unknown} */ x) => String(x ?? '').split('\n').map((l) => t(l.replace(/^\s*[-*•]\s*/, ''))).filter(Boolean);

export const SERVICE_ITEM = /\b(lawns?( (care|service|maintenance))?|mow(ing|ed|s)?|fertiliz\w+|landscap(ing|ers?)|snow (removal|plow\w*)|plowing|trash (pickup|collection)|pool (service|cleaning)|window (washing|cleaning)|cleaning (crew|service|company)|janitor\w*|gutter cleaning|irrigation)\b/i;
/** 说的是会费里包的日常服务没做。被罚自己草没剪、工人弄坏东西不算。 */
export const servicePaidNotDone = (/** @type {string} */ said) => SERVICE_ITEM.test(said)
  && /\b(dues|assessments?|fees?|HOA pays|association pays)\b[^.!?]{0,60}\b(cover|pay|paid|include)\w*\b|\b(pay|paid|paying)\b[^.!?]{0,60}\b(dues|for (it|this|that|the|full))\b/i.test(said)
  && /\b(stopp?(ed)?|skipp(ed|ing)|missed|not (been )?(done|doing|happening|fertiliz\w+|mow\w+|getting|coming)|never (came|come|comes|done|shows?|showed)|nothing but (weeds|clover)|only (weeds|clover)|hasn'?t|haven'?t|isn'?t (being )?done)\b/i.test(said.replace(/\u2019/g, "'"));

/** @typedef {{ service?: string, seen?: string, since?: string, history?: string, stopped?: string, health?: boolean, promised?: string, share?: string, hoaName?: string, name?: string, home?: string, today?: string }} Paid */

export function paidServiceLetter({ service = '', seen = '', since = '', history = '', stopped = '', health = false, promised = '', share = '', hoaName = '', name = '', home = '', today = fineToday() } = /** @type {Paid} */ ({})) {
  const due = human(addDays(today, SERVICE_DAYS));
  const s = t(service) || 'a service';
  const past = lines(history);
  const asks = [
    `What the contract says about ${s}: what is to be done, how many times a year, and in which areas. Please send that page to the owners.`,
    'The dates it was done this year, and the dates still to come.',
    ...(t(stopped) ? ['Who may tell the contractor to stop or change the work. Please confirm to the contractor in writing that only the board or its manager can.'] : []),
    ...(health ? ['A separate arrangement for the neighbor with the health concern. Ask the contractor what it can offer, such as leaving out the strip next to that home, another product, or a notice the day before. Then the other homes can keep the service.'] : []),
    'What happens with the visits that were missed: made up this season, or taken off the bill.',
    'Who will check the work from now on, how often, and where owners should report a problem.',
    ...(t(promised) ? [`The answer that was promised: ${t(promised)}. Please send it to every home affected.`] : []),
  ];
  return [
    `To the Board of Directors and the manager${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    `Our dues pay for ${s}${t(share) ? ` (${t(share)})` : ''}, and it is not being done as it should.${t(seen) ? ` What I see: ${sentence(seen)}` : ''}${t(since) ? ` I first reported it ${/^(on|in|about|around|last|this|\d+ \w+ ago)\b/i.test(t(since)) ? '' : 'on '}${t(since)}.` : ''}`,
    ...(past.length ? ['', 'Since then:', ...past.map((x) => `- ${sentence(x)}`)] : []),
    ...(t(stopped) ? ['', `Why it stopped, as I understand it: ${sentence(stopped)}`] : []),
    '',
    `Please tell me in writing, by ${due}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    `If this needs a board decision, please put it on the agenda of the next meeting and tell me the date. If I have no answer by ${due}, I will ask the other homes affected to sign this request with me.`,
    '',
    'Please reply to this email.',
    ...([t(name), t(home)].some(Boolean) ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}

export const paidServiceJointItems = (/** @type {Paid} */ { service = '', stopped = '', health = false }) => (t(service) ? [
  `Send the owners the part of the contract that covers ${t(service)}, and the dates it was done this year.`,
  ...(t(stopped) ? ['Confirm to the contractor in writing that only the board or its manager can stop or change the work.'] : []),
  ...(health ? ['Make a separate arrangement next to the home with the health concern, so that the other homes keep the service.'] : []),
  'Have the missed visits made up, or take them off the bill, and tell the owners which.',
  'Name the person who checks the work and where owners report a problem.',
] : []);
