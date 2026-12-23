/* 业主大会来的人不够，董事会说“那就由我们自己定”（2026-12-23，r/HOA x4kyaz，华盛顿州公寓：想在会上过新规矩和年度预算，人数不够；董事会说可以自己通过，
 * 也没让到场的人对预算表决；董事会平时开会从不通知，只在事后发会议记录）。
 * 两边各有道理：人数不够，业主那天确实定不了；但这不会给董事会多出一项本来没有的权。有些事（多数是日常规矩）本来就可以由董事会定，所以问“哪一条说归谁定”，不说它越权。
 * 预算另有一条：好些州写明，业主的预算会不论到没到法定人数都算数，过半数全体业主反对才否决。那天到场的人本来就该能投。这也意味着人来得少，预算多半会通过，照实说。
 * 什么时候算完：每一项都说清归谁定；归业主的，补开一次人数够的会并投完；归董事会的，先把文字发给每一户，再在公开的会上表决。
 * 人数够不够靠的是每一户，所以第二封直接写给全体业主：上次白开了，这次来不来、不来就把委托书交给谁。 */
import { human } from './dates.mjs';
import { DUES } from './dues-rules.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { LAW_NOTES } from './law-notes.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');

/** 他说的是：业主会人数不够，董事会就要自己定。只说人数不够、没说董事会接手的不算。 */
export function boardAfterNoQuorum(/** @type {unknown} */ said) {
  const s = String(said ?? '').replace(/\u2019/g, "'");
  const short = /\b(?:no|not (?:have|get|reach|meet|make) (?:a |the )?|(?:didn't|did not|don't|never|couldn't|failed to|without) (?:have |get |reach |meet |make |getting |reaching |meeting |having )?(?:a |the |enough (?:people |owners )?for (?:a )?)?|lack(?:ed|ing|s)?(?: of)? (?:a )?|short of (?:a )?|(?:not enough|too few) (?:\w+ ){1,5}for (?:a )?)\s*quorum\b|\bquorum (?:was|is|were) (?:not|never) (?:met|reached|present|achieved)\b|\bquorum (?:wasn't|isn't) (?:met|reached|present|achieved)\b/i.test(s);
  const took = /\b(?:board|directors|they)\b[^.!?\n]{0,60}\b(?:can|could|may|will|would|going to|allowed to|able to|have the (?:right|power|authority) to|just|then|went ahead and|decided to)\b[^.!?\n]{0,40}\b(?:pass(?:es|ed)?|adopt(?:s|ed)?|approv(?:es?|ed)|vot(?:es?|ed)|decid(?:es?|ed)|makes?|chang(?:es?|ed)|implement|enact)\b/i.test(s);
  return short && took;
}
/** 会上要定的事里有预算。 */
export const budgetToo = (/** @type {unknown} */ s) => /\bbudget|\bdues\b|\bassessments?\b/i.test(String(s ?? ''));

/** 条文写明“不论到没到法定人数”预算都照样算数的州（56 个辖区查过，原句在 law-sweeps/budget-no-quorum.mjs）。亚利桑那公寓不列：章程可以让董事会自己定预算。 */
const EITHER = ['Alaska', 'Colorado', 'Delaware', 'Nevada', 'North Carolina', 'Vermont', 'Washington', 'West Virginia'];
const CONDO = ['Alabama', 'Maine', 'Missouri', 'Nebraska', 'New Hampshire', 'New Mexico'];
/** @returns {{ law: string, share: string } | null} */
export function budgetWithoutQuorum(/** @type {string} */ state, condo = false) {
  if (!(EITHER.includes(state) || (condo ? CONDO.includes(state) : state === 'Kentucky'))) return null;
  const r = DUES[state]?.rule({ kind: condo ? 'condo' : 'hoa', up: 100, homes: 100, docs: true });
  if (r?.mode !== 'reject') return null;
  return { law: r.law, share: state === 'New Hampshire' ? 'two-thirds of all owners' : state === 'Alabama' ? 'a majority of the owners present in person or by proxy' : 'a majority of all owners' };
}
const budgetLaw = (/** @type {string} */ state, /** @type {boolean} */ condo) => {
  const b = budgetWithoutQuorum(state, condo);
  return b ? `Under ${b.law}, ${state === 'Kentucky' ? 'a budget more than 15 percent above last year' : 'the yearly budget'} goes to a meeting of the owners and is ratified unless ${b.share}${['Alabama', 'Kentucky'].includes(state) ? '' : ' (or a larger number set in your declaration)'} reject it, whether or not a quorum is present.` : '';
};

/** 董事会开会没按规矩来（没通知、不公开），要请法院撤掉那次决定，最晚哪天（56 个辖区查过，原句在 law-sweeps/board-action-challenge.mjs）。路州只管独栋小区。 */
const CHALLENGE = {
  Connecticut: { days: 60, cite: 'Conn. Gen. Stat. §47-250(b)(10)' },
  Delaware: { days: 60, cite: '25 Del. C. §81-308A' },
  Kansas: { days: 60, cite: 'K.S.A. 58-4612(j)' },
  Louisiana: { days: 60, cite: 'La. R.S. 9:1141.26(B)(9)', hoa: true },
  Vermont: { days: 60, cite: '27A V.S.A. §3-108(b)(10)' },
  Washington: { days: 90, cite: 'RCW 64.90.445(2)' },
};
export function challengeLimit(/** @type {string} */ state, condo = false) {
  const c = /** @type {Record<string, { days: number, cite: string, hoa?: boolean }>} */ (CHALLENGE)[state];
  return c && !(c.hoa && condo) ? c : null;
}
export function challengeStep(/** @type {string} */ state, condo = false) {
  const c = challengeLimit(state, condo);
  return c ? [{ title: `Mind the ${c.days} days`, text: `In ${state}, a board decision made without following the meeting rules still stands unless a court sets it aside, and a lawsuit over that must start within ${c.days} days after the minutes are approved or owners are sent the record of the decision, whichever is later (${c.cite}). Write down both dates. If the days are running out and the decision matters to you, talk to a lawyer before they end.` }] : [];
}

/** @typedef {{ rule?: string, meetingOn?: string, problems?: string[], facts?: string, state?: string, condo?: boolean, hoaName?: string, name?: string, home?: string, today?: string }} Q */
export function noQuorumLetter({ rule = '', meetingOn = '', problems = [], facts = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() } = /** @type {Q} */ ({})) {
  const budget = budgetToo(rule);
  const unannounced = problems.includes('nonotice');
  const c = challengeLimit(state, condo);
  const asks = [
    'For each item, tell me the section of the declaration, the bylaws or the law that says who decides it: the owners or the board.',
    'For anything the owners decide, confirm that it is not in effect, and set a new date for the owners\' meeting. Please send every home the notice, the exact wording, and a proxy or ballot form if our documents allow one.',
    'For anything the board may decide, send every owner the exact wording first, name the open board meeting where it will be voted on, and let owners comment before the vote. Until then, please do not enforce it.',
    ...(budget ? ['For the budget, send me the date it was sent to owners, the notice of the meeting where owners could reject it, and the budget now in effect. If the owners who came were not given a vote on it, please give owners that vote at the new meeting.'] : []),
    'Send me the number of homes needed for a quorum and the section that sets it, how many homes came in person and by proxy, and the minutes.',
    `Send every owner the dates of the next board meetings${unannounced ? '. Until now I have only seen minutes afterwards' : ', with the agenda ahead of each one'}.`,
  ];
  const open = /** @type {Record<string, string>} */ (LAW_NOTES.open_meetings)[state] || '';
  const law = [budget ? budgetLaw(state, condo) : '', open].filter(Boolean);
  return [
    `To the Board of Directors and the manager${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    `Too few owners came to the owners' meeting${t(meetingOn) ? ` (${t(meetingOn)})` : ''} for a quorum. I understand the board then said it could decide by itself: ${t(rule) || 'the items that were on the agenda'}.`,
    ...(t(facts) ? [`${t(facts)}.`] : []),
    '',
    'Without a quorum, the owners could not pass anything that day. That does not give the board a power it did not have before the meeting. Some of these items may be the board\'s to decide anyway, and others may need the owners. Every owner should know which is which.',
    '',
    `Please, by ${human(addDays(today, DAYS))}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...law.flatMap((x) => ['', x]),
    ...(c ? ['', `If the board has already voted on any of this, please send the minutes now. ${c.cite} gives owners a limited time to question a vote taken without following the meeting rules, and I would rather settle it here.`] : []),
    '',
    'I would like the next meeting to count, and I will ask my neighbors to come or send a proxy. Please reply to this email.',
    ...([t(name), t(home)].some(Boolean) ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}

/** 给每一户：上次没开成，这次要凑够人。只讲要投什么、怎么算数，不劝赞成还是反对。 */
export function nextMeetingNote({ rule = '', meetingOn = '', state = '', condo = false, hoaName = '', name = '', home = '' }) {
  const b = budgetToo(rule) ? budgetWithoutQuorum(state, condo) : null;
  return [
    `To every owner in ${t(hoaName) || 'our community'}`,
    '',
    `Too few of us came to the last owners' meeting${t(meetingOn) ? ` (${t(meetingOn)})` : ''}, so the owners could not pass anything. I understand the board said it could decide by itself: ${t(rule) || 'the items that were on the agenda'}. I have asked the board in writing which of these the owners decide, and for a new meeting date.`,
    '',
    'You may be for or against these items. Either way, a vote only counts if enough homes take part. Please reply to me with:',
    '1. Whether you will come to the next meeting, and which evenings or weekends suit you.',
    '2. If you cannot come, whether you would send a signed proxy, if our documents allow it. You choose who votes for you.',
    '3. Whether you received a notice of the last meeting, and how: mail, email or a posted sign.',
    '4. What you think of the items, in a sentence. I will pass on the number of homes for and against, without names unless you agree.',
    ...(b ? ['', `${state === 'Kentucky' ? 'If the budget is more than 15 percent above last year, it' : 'The budget'} works the other way around. It passes unless ${b.share} vote against it, even if few people come (${b.law}). If you do not want it, staying home does not count as a no.`] : []),
    ...([t(name), t(home)].some(Boolean) ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}

export const noQuorumJointItems = (/** @type {string} */ rule) => [
  `Tell every owner which section says who decides each of these, the owners or the board: ${t(rule) || 'the items on the last agenda'}.`,
  'Hold the owners\' meeting again, and send every home the notice, the exact wording, and a proxy or ballot form if our documents allow one.',
  'For anything the board may decide, send owners the wording first and vote on it at an open board meeting, after owners can comment.',
  'Until then, do not enforce the new rules against any home.',
];

export const noQuorumSteps = (/** @type {string} */ rule, /** @type {string} */ state, condo = false) => [
  { title: 'Ask who decides each item', text: 'A missed quorum gives the board no new power, but some items, often everyday rules, may be its to decide anyway. The letter asks for the section on each one, and for owners to see the wording before any vote.' },
  { title: 'Fill the next meeting', text: 'Send the second letter to every owner you can reach, and leave a printed copy at the doors of the rest, not in the mailboxes. Count the homes that will come or send a proxy, and give that number to the board. Check whether your bylaws lower the quorum for a second try: some do.' },
  ...(budgetToo(rule) ? [{ title: 'The budget may pass without a quorum', text: budgetWithoutQuorum(state, condo) ? `${budgetLaw(state, condo)} So an empty room helps it pass. To stop it, collect enough homes against it with "Remove directors or call a vote".` : 'In some states owners get a meeting to reject the budget, and it passes unless enough of them do. In others the board adopts it. The letter asks which section applies to you.' }] : []),
  ...challengeStep(state, condo),
  { title: 'If the board goes ahead anyway', text: 'Ask for the minutes and the votes. Owners can also call their own meeting with enough signatures, and vote on the rule or on who sits on the board.' },
];
