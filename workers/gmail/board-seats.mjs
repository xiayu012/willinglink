/* 没人肯进董事会：给每一户一封信，把“谁来当董事”拆成几件说得清的小事让人挑（2026-12-23，r/HOA 1wu0ry6；页面从 2026-12-13 的 CO 案例 1yjcuxt 改来）。
 * 先想邻居那边：不是懒，是“进董事会”听起来没有边、没有头，又看得见现在那位被人甩脸色。所以每一项都有名字，回一个数字就行。
 * 推动力只用事实：账单不会因为没人当董事就停，每户多少钱照他说的写。不写“法院会派人接管”：那要有人去申请，多数州也没有这一条；jimmy 12-13 否掉过火灾、盗款那一串。
 * 不写“每月只要两小时”这类没人说过的数。请管理公司不等于不用董事会：公司也要有人给它指示、看它的账。
 * 第二封：有人答应了，就要有人正式任命他，不然答应了也不算董事。只剩他一位在任的，替他写好任命记录；还有别的董事在，就请他们表决，不想干的顺便把席位让出来。 */
import { fillLaw } from './board-seats-law.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const SEAT_DAYS = 10;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;\s]+$/, '');
const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
const listOf = (/** @type {unknown} */ x) => String(x ?? '').split(/[;\n]+/).map((s) => t(s.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, ''))).filter(Boolean).map(cap);
export const JOBS = ['Keep the books and see that the bills are paid', 'Get prices for repairs and upkeep, and check the work', 'Write the meeting notes and answer owners\' emails'];

const TERM_END = /\b(?:when|once|until|after|before|at) (?:my|our|this|the) (?:current )?term(?:'s)? (?:is up|is over|ends?|expires?|runs out)\b|\b(?:the )?end of my term\b|\bmy term (?:is up|is over|ends?|expires?|runs out)\b|(?:\b(?:not|never)|n['’]t) (?:going to |planning to |be )?(?:run|running|serve|serving|seek|seeking|stand|standing|renew|renewing)\b[^.!?\n]{0,30}\b(?:again|term|re-?election)\b/i;
/** 他说的是“任期满就不干了”，不是现在就辞。 */
export const leavesAtTermEnd = (/** @type {string} */ text) => TERM_END.test(text);
/** 他要的是找人来接，不是要一封辞职信。 */
export const wantsPeople = (/** @type {string} */ text) => /\bvolunteers?\b|\b(?:no ?one|nobody|none of (?:the|our|my) (?:owners|neighbors))\b[^.!?\n]{0,40}\b(?:run|serve|step up|join|volunteer|help|take (?:it|over|my))\b|\bget (?:more )?(?:people|neighbors|owners|someone|anyone)\b[^.!?\n]{0,40}\b(?:board|serve|step up|join)\b/i.test(text);
/** 他自己说要辞职信，那就另写。 */
export const asksToResign = (/** @type {string} */ text) => /\bresign(?:ation|ing)?\b|\bstep(?:ping)? down\b|\bquit(?:ting)?\b/i.test(text);

const words = (/** @type {string} */ x) => new Set(x.toLowerCase().match(/[a-z0-9$]{3,}/g) ?? []);
/* 同一件事“钱”和“已经做了”两栏都填了（“2027 年刚好收支平衡”）：信里只留一遍。 */
const same = (/** @type {string} */ a, /** @type {string} */ b) => {
  const A = words(a), B = words(b);
  const both = [...A].filter((x) => B.has(x)).length;
  return both >= 4 && both / Math.min(A.size, B.size) > 0.7;
};
const FALLBACK = 'None of these, but I will come to an owners\' meeting and vote';
/** @param {{ who?: string, directors?: string, money?: string, waiting?: string, reserves?: string, done?: string, leaving?: string, help?: string, jobs?: string, company?: string, hoaName?: string, name?: string, role?: string, home?: string, today?: string }} p */
export function boardSeatsLetter({ who = '', directors = '', money = '', waiting = '', reserves = '', done = '', leaving = '', help = '', jobs = '', company = '', hoaName = '', name = '', role = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, SEAT_DAYS));
  const mine = who === 'director';
  const n = t(directors);
  // 只有他说了还剩几位才写“短缺”：席位满着、只是老是那几个人出力的协会，不能说董事会缺人（2026-12-23，1052lk8）。
  const left = !n ? 'Our board needs more hands.' : /^(1|one)$/i.test(n) ? 'Our board is down to one director.' : /^\d+$|^(two|three|four|five|six|seven)$/i.test(n) ? `Our board is down to ${n} directors.` : `Our board is short of people: ${n}.`;
  const did = mine ? listOf(done) : [];
  const facts = [...listOf(money).filter((x) => !did.some((y) => same(x, y))), ...listOf(waiting).map((x) => `Waiting now: ${x}`), ...(t(reserves) && !/\breserves?\b/i.test(money) ? [/\breserves?\b/i.test(reserves) ? cap(t(reserves)) : `Reserves: ${t(reserves)}`] : [])];
  const work = listOf(jobs).length ? listOf(jobs) : JOBS;
  const picks = ['A board seat until the next election', ...work, FALLBACK];
  return [
    hoaName ? `To every owner, ${t(hoaName)}` : 'To every owner',
    '',
    `${left} The bills come whether or not anyone serves, and every home pays them.`,
    ...(facts.length ? ['', 'Where we stand:', ...facts.map((x) => `- ${x}.`)] : []),
    ...(did.length ? ['', 'What has been done so far:', ...did.map((x) => `- ${x}.`)] : []),
    ...(mine && t(leaving) ? ['', `I am leaving the board ${t(leaving)}. Someone has to be in place before then.`] : []),
    '',
    'You do not have to take on everything. Please pick one:',
    ...picks.map((x, i) => `${i + 1}. ${x}.`),
    '',
    `Reply to all with the number by ${due}.${mine && t(help) ? ` ${cap(t(help))}.` : ''}`,
    '',
    `If too few of us pick 1, the next step is to ask every home to choose: share the work, or pay a company to do it.${t(company) ? ` The price for a company: ${t(company)}.` : ''} A company still needs a board to instruct it and check its bills.`,
    ...([name, role, home].filter(Boolean).length ? ['', ...[name, role, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 第二封：把答应了的人正式放进席位。 @param {{ who?: string, alone?: boolean, volunteers?: string, state?: string, hoaName?: string, name?: string, role?: string, home?: string, today?: string }} p */
export function seatAppointment({ who = '', alone = false, volunteers = '', state = '', hoaName = '', name = '', role = '', home = '', today = fineToday() }) {
  const names = listOf(volunteers.replace(/,| and /g, ';'));
  const law = fillLaw(state);
  const sign = [name, role, home].filter(Boolean);
  if (who === 'director' && alone) {
    if (!names.length) return null;
    return {
      title: 'Record of the appointment, for the minutes', recipient: 'Every owner and the people appointed', subject: 'New directors appointed', watch: false,
      body: [
        `Record of the board${hoaName ? `, ${t(hoaName)}` : ''}`,
        human(today),
        '',
        'As the only director in office, I appoint these owners to the empty board seats until the next election:',
        ...names.map((x) => `- ${x}`),
        ...(law ? ['', law] : []),
        '',
        'Each of them has told me they agree to serve. I will put this record in the minutes and tell every owner.',
        ...(sign.length ? ['', ...sign] : []),
      ].join('\n'),
    };
  }
  const due = human(addDays(today, SEAT_DAYS + 7));
  return {
    title: names.length ? 'Ask the board to appoint them' : 'When someone says yes: ask the board to appoint them', recipient: 'Every director and the manager', subject: 'Please fill the empty board seats',
    body: [
      hoaName ? `To the board of directors, ${t(hoaName)}` : 'To the board of directors',
      '',
      ...(names.length ? ['These owners have offered to serve:', ...names.map((x) => `- ${x}`)] : ['I am asking every owner who can serve, and will send you the names of those who say yes.']),
      '',
      `Please vote by ${due} to appoint them to the empty seats, and record the vote in the minutes. If our bylaws require something else, send me the section.`,
      ...(law ? ['', law] : []),
      ...(who === 'director' ? ['', 'If you no longer want your own seat, reply with your last day so that it can be filled too.'] : []),
      ...(sign.length ? ['', ...sign] : []),
    ].join('\n'),
  };
}
