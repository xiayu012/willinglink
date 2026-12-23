// 开发商还控制着 HOA、业主想接手（2026-12-17，语义近邻约 1,700 个帖子「业主怎么组织起来管自己的社区」，一半没被覆盖）。
// 2026-12-23（r/HOA 1x0vyuw）：很多州写明卖到一定比例后业主就该选自己的董事，条文表在 developer-control.mjs。
//   问已卖多少户、一共规划多少户（口头问，不要文件），代码算到没到节点、第几户触发、该选几席、最晚哪天：
//   到了就引条文、要求办这次选举并给日期；没到照实说还差几户，不要求提前选；不知道户数就先问开发商。没有按比例规定的州照旧只要移交安排，不引法条。
// 不假定开发商恶意：多半是没人提起，所以信里说“可能只是没排上”，并请对方指出户数不对或法律不适用。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { controlFact, controlRule, seatShare, stepLaw, stepsFor } from './developer-control.mjs';

export const TURNOVER_DAYS = 14;
/** 期限已过（或不知道哪天触发）时，请他们在多少天内开会：给够章程常见的 10 到 30 天通知期。 */
export const ELECTION_DAYS = 45;
export const TURNOVER_PROBLEMS = {
  control: 'The developer still controls the board',
  noboard: 'There is no board or owners meeting yet',
  promised: 'Promised amenities are not finished',
  records: 'Owners are not shown the budget or records',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const count = (x) => {
  const m = String(x ?? '').match(/\d[\d,]*/);
  return m ? Number(m[0].replace(/,/g, '')) : 0;
};
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'}`;
const homes = (n) => `${n} more ${n === 1 ? 'home' : 'homes'}`;
/** 小区哪年设立：“2007”“around 2007”都认，没有年份就是 0。 */
export const yearOf = (x) => Number(String(x ?? '').match(/\b(?:19|20)\d\d\b/)?.[0] ?? 0);
/** 刚好触发节点的是第几户。 */
const homesAt = (total, at) => Math.ceil(total * at - 1e-9);

/** 触发节点那一户的过户日：要有年份才认，“last spring”这类不算日期。 */
export function markDay(raw, today = fineToday()) {
  const s = String(raw || '').trim();
  const iso = s.match(/^(20\d\d)-(\d\d)-(\d\d)$/);
  const d = iso ? new Date(`${s}T12:00:00Z`) : /\b20\d\d\b/.test(s) && /\d{1,2}(st|nd|rd|th)?,? 20\d\d|\d{1,2}\/\d{1,2}\/20\d\d/.test(s) ? new Date(`${s.replace(/(\d)(st|nd|rd|th)\b/, '$1')} 12:00 UTC`) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  const day = d.toISOString().slice(0, 10);
  return day <= today ? day : '';
}
function addMonths(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

/** 董事会人数知道时，直接说几席；比例一律往上进（条文都是“不少于”）。 */
function seatsText(s, board) {
  if (!board || ['all', 'committee', 'one'].includes(s.seats)) return seatShare(s);
  if (s.seats === 'allbutone') return `${board - 1} of the ${board} directors`;
  const n = s.seats === 'majority' ? Math.floor(board / 2) + 1 : Math.max(1, Math.ceil(board * s.seats - 1e-9));
  return `at least ${n} of the ${board} directors`;
}

/**
 * 算到哪一步了。law：这个州有没有按比例的规定；sold/total 没填或对不上就是 0；now：已经到了的最后一个节点；next：下一个节点。
 * mark：第几户触发；due：法定最晚日期（知道触发日才有）；holdBy：信里请他们最晚哪天开会。
 */
export function controlStatus({ state = '', condo = false, homesSold = '', homesPlanned = '', boardSize = '', markDate = '', builtYear = '', today = fineToday() } = {}) {
  const rule = controlRule(state, condo, yearOf(builtYear));
  const total = count(homesPlanned);
  const typed = String(homesSold ?? '').trim() !== '' && /\d/.test(String(homesSold));
  const sold = count(homesSold);
  const known = typed && total > 0 && sold <= total;
  const steps = rule ? stepsFor(rule, known ? total : 0) : [];
  const reached = known ? steps.filter((s) => sold >= homesAt(total, s.at)) : [];
  const now = reached.at(-1) ?? null;
  const next = known ? steps.find((s) => sold < homesAt(total, s.at)) ?? null : null;
  const day = now ? markDay(markDate, today) : '';
  const due = !now || !day ? '' : now.within === '3 months' ? addMonths(day, 3) : typeof now.within === 'number' ? addDays(day, now.within) : day;
  const board = count(boardSize);
  return {
    law: Boolean(rule), rule, known, wrong: typed && total > 0 && sold > total, sold, total, now, next, board: board < 50 ? board : 0,
    mark: now ? homesAt(total, now.at) : 0,
    left: next ? homesAt(total, next.at) - sold : 0,
    due, holdBy: due && due >= addDays(today, 10) ? due : addDays(today, ELECTION_DAYS),
  };
}

const counted = (c) => {
  const except = c.rule?.builders ? 'to owners other than the developer or a builder' : 'to owners other than the developer';
  return `By my count, ${c.sold} of the ${c.total} homes planned for our community have been sold ${except}`;
};
/** 这个节点请他们办的事。 */
function meetingAsk(c) {
  // 不知道触发日，就不知道法定最晚日期是不是更晚：对方按法定日期办也行，别逼他早于法律。
  const by = `no later than ${human(c.holdBy)}${!c.due && (typeof c.now.within === 'number' || c.now.within === '3 months') ? ', or by the legal deadline if that is later' : ''}`;
  if (c.now.seats === 'committee') return `Hold the meeting where owners choose the transitional advisory committee ${by}`;
  if (c.now.seats === 'all') return `Hold a meeting where the owners elect the board ${by}`;
  return `Hold a meeting where owners other than the developer elect ${seatsText(c.now, c.board)} ${by}`;
}
const NOTICE = 'Send every owner a notice with the date, time and place of that meeting, and how an owner can run';

/** 页面上收件人上面的一句：到没到、还差多少。 */
export function turnoverNote(a = {}) {
  const c = controlStatus(a);
  if (!a.state) return null;
  if (c.wrong) return 'The homes sold cannot be more than the homes planned. Please check the two numbers.';
  if (!c.law) return 'We found no law here that says when owners must get board seats, so the letter cites none. Your declaration usually says when the developer hands over.';
  if (!c.known) return 'Fill in how many homes are sold and how many are planned, and the letter says whether owners are due seats now. A rough count is fine. Without it, the letter asks the developer for the count.';
  if (!c.now) return `Not there yet: ${homes(c.left)} to go before owners elect ${c.next.seats === 'committee' ? 'the advisory committee' : c.next.seats === 'all' ? 'the board' : 'their first seats'}. The letter says so and asks for the plan.`;
  const late = c.due && c.due < (a.today || fineToday()) ? ` The legal date was ${human(c.due)}.` : c.due ? ` The legal date is ${human(c.due)}.` : '';
  return `You have reached it: ${seatsText(c.now, c.board)}, chosen by owners.${late} Developers often just have not scheduled it, so the letter asks for the election and gives a date.${c.rule.basis === 'interest' || c.rule.basis === 'votes' ? ' The law counts shares of ownership or votes, not homes, so yours may differ a little.' : ''}`;
}

/** 请邻居一起签时向董事会提的几条。 */
export function turnoverJointItems(a = {}) {
  const c = controlStatus(a);
  if (c.now) return [`${meetingAsk(c)}${c.now.cite ? ` (${c.now.cite})` : ''}`, NOTICE, 'Tell the owners how many homes have been sold and how many are planned'];
  return [
    'Tell the owners in writing the date, or the conditions, at which the developer will hand over control',
    `Tell the owners how many homes have been sold and how many are planned${c.next ? `, and when owners will elect ${c.next.seats === 'committee' ? 'the advisory committee' : 'directors'}` : ''}`,
    'Send the owners the current budget, the reserve balance and the latest financial statement',
  ];
}

/** 给“赢下董事会选举”那一页带过去的内容。没到节点返回 null。 */
export function turnoverElection(a = {}) {
  const c = controlStatus(a);
  if (!c.now || c.now.seats === 'committee') return null;
  return { mode: 'election', state: a.state, kind: a.condo ? 'condo' : 'hoa', homes: String(c.sold), hoaName: String(a.hoaName || ''), name: String(a.name || ''), home: String(a.home || '') };
}

export function developerTurnoverLetter({ problems = /** @type {string[]} */ ([]), since = '', state = '', condo = false, homesSold = '', homesPlanned = '', boardSize = '', markDate = '', builtYear = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, TURNOVER_DAYS);
  const has = (k) => problems.includes(k);
  const c = controlStatus({ state, condo, homesSold, homesPlanned, boardSize, markDate, builtYear, today });
  const raised = [
    has('control') && 'the developer still appoints or controls the board',
    has('noboard') && 'we have not had an owners meeting or an elected board',
    has('promised') && 'some of the amenities promised to buyers are not finished',
    has('records') && 'owners have not been shown the budget or the association records',
  ].filter(Boolean);
  const count1 = c.law && !c.known;
  const asks = [
    c.now ? 'The number of homes sold and the number planned, by your records' + (c.due ? '.' : typeof c.now.within === 'number' || c.now.within === '3 months' ? `, and the closing date of the ${nth(c.mark)} sale.` : '.')
      : 'The date, or the conditions in the governing documents, at which the developer will hand control of the association to the owners, and the date of the first owners meeting.',
    ...(count1 ? ['The number of homes sold so far and the number planned, counting every future phase.'] : []),
    ...(!c.now && c.next ? ['Whether my count is right, and when you expect to hold that election.'] : []),
    ...(c.now ? ['The date, or the conditions in the governing documents, at which the developer will hand over the rest of its control.'].filter(() => c.now.seats !== 'all') : []),
    'The names of the current directors and who appointed each of them.',
    'The current annual budget, the reserve account balance, and the most recent financial statement.',
    'A copy of the recorded declaration, the bylaws and any amendments.',
    ...(has('promised') ? ['The schedule for completing the amenities promised to buyers.'] : []),
  ];
  const past = c.due && c.due < today;
  const law = !c.law ? (c.known ? [`${counted(c)}.`] : [])
    : !c.known ? [controlFact(state, condo, 0, yearOf(builtYear))]
      : c.now ? [
        `${counted(c)}. ${stepLaw(c.rule, c.now)}`,
        ...(c.due ? [`The ${nth(c.mark)} sale closed on ${human(markDay(markDate, today))}, so ${typeof c.now.within === 'number' || c.now.within === '3 months' ? `the last day ${past ? 'was' : 'is'} ${human(c.due)}` : 'that point has passed'}.`] : [`The ${nth(c.mark)} sale reached that point.`]),
        ...(c.rule.limit ? [c.rule.limit] : []),
      ] : [`${counted(c)}. ${stepLaw(c.rule, c.next)} That is ${homes(c.left)}, so I am not asking for that election yet.${c.rule.limit ? ` ${c.rule.limit}` : ''}`];
  return [
    hoaName ? `To the developer and the manager, ${hoaName}` : 'To the developer and the manager',
    '',
    `I am an owner${hoaName ? ` in ${t(hoaName)}` : ''}${since ? ` since ${t(since)}` : ''}. I am asking for a clear plan to hand the association over to the owners${raised.length ? `, because ${raised.join('; ')}` : ''}.`,
    ...(law.length ? ['', law.join(' ')] : []),
    ...(c.now ? ['', 'It may simply not have been scheduled yet. Please:', `1. ${meetingAsk(c)}.`, `2. ${NOTICE}.`] : []),
    '',
    `Please ${c.now ? 'also ' : ''}send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    ...(c.law ? [`If ${c.known ? 'my count is wrong, or ' : ''}this law does not cover our community, please tell me why in writing.${c.now && c.rule.next ? ` I also understand that ${c.rule.next}.` : ''}`, ''] : []),
    `If I do not have a written answer by ${human(addDays(today, 30))}, I will send this letter to the other owners and ask them to sign a joint request with me.`,
    '',
    'Several owners would like to take part in the handover. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
