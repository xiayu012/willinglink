// 选举的日子被一步步往后推（2026-12-23 读帖，r/HOA si745k，佛州 HOA）：五位候选人早就交了参选表，提名委员会却定在会前十七天才开，选票会前十天才寄。
// 原来的信写“通知太晚，业主没机会报名”，和事实对不上，董事会一句“五个人都报了”就能顶回来。
// 站在董事会一边看：他们可能只是拖拉。所以不说故意，只请他们现在就补，并答应不因为委员会迟了就去掉已经报名的人。
// 不要求推迟：推迟是把日子交回给他们定；实在来不及，就请他们同时说好新日子。真正决定胜负的是收委托票，在联名那一页（election-votes.mjs）。
// 不新引法条：本州选举条文由 board-election.mjs 传进来；能不能用委托票看 proxy-rules.mjs。
import { electionMethod, electionRule } from './proxy-rules.mjs';

const t = (/** @type {unknown} */ x) => String(x || '').trim().replace(/[.\s]+$/, '');
const cap = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}.` : ''; };

/** 他说候选人已经报上名了：那就不是“没机会报名”。 */
export function candidatesIn(/** @type {string} */ said) {
  return said.split(/(?<=[.!?])\s+|\n+/).some((s) => /\bcandidates?\b/i.test(s) && !/\b(rejected|refused|not accepted|denied|too late|disqualified|missed)\b/i.test(s)
    && /\b(already|have|has)\b[^.]{0,40}\b(turned in|submitted|filed|handed in|sent in|signed up|registered)\b/i.test(s));
}

const proxies = (/** @type {string} */ state, /** @type {string} */ kind) => Boolean(state) && electionMethod({ state, kind }).by !== 'ballot' && !electionRule(state, kind).boardForm;

/** @returns {string[]} */
export function calendarAsks({ state = '', kind = '' }) {
  const ok = proxies(state, kind);
  return [
    'Confirm in writing that every owner who has signed up to run will be on the ballot, and send all owners the list.',
    'Complete now any step our documents require before the election, such as appointing a nominating committee, and tell owners the date it was done. A step the association takes late should not remove anyone who signed up on time.',
    `Send every owner the ballot${ok ? ' and the proxy form' : ''} now, and say how, where and by when to return ${ok ? 'them' : 'it'}.`,
    ...(ok ? ['Confirm that a signed proxy with everything the law and our bylaws require will be counted, even if it is not on the association’s own form. If you disagree, send me the provision.'] : []),
    'Tell owners how many homes must take part for the election to count.',
    'If too few homes take part, announce the new date, time and place at the meeting itself, so the election is finished and not put off for another year.',
    'If a required step cannot be done in time, tell every owner how you will correct it, and if the meeting has to move, give the new date in the same notice.',
  ];
}

export function calendarLetter({ day = '', calendar = '', rule = '', item = '', law = '', due = '', state = '', kind = '', hoaName = '', name = '', home = '' }) {
  const words = String(rule || '').trim().replace(/^["“”\s]+|["“”\s]+$/g, '');
  return [
    `To the Board of Directors and the manager${hoaName ? `, ${hoaName}` : ''}`,
    '',
    `Owners have signed up to run in our election of directors${day ? ` on ${day}` : ''}. The dates set this year leave owners little time to hear from the candidates and to vote. Please settle the steps below now, while there is still time.`,
    ...(t(calendar) ? ['', cap(calendar)] : []),
    ...(words ? ['', `Our documents say: “${words}”`] : []),
    ...(law ? ['', law] : []),
    '',
    `Please, ${due ? `by ${due}` : 'before the meeting'}:`,
    ...[...calendarAsks({ state, kind }), ...(t(item) ? [`Answer in writing: ${t(item)}.`] : [])].map((a, i) => `${i + 1}. ${a}`),
    '',
    'I am raising this before the meeting so that it can be corrected now and nobody has to dispute the result later.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.? \\d{1,2}\\b(?!,? 20\\d\\d)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.? \\d{1,2},? 20\\d\\d';
/** 联名页“赢下选举”要的两样：开会日子、章程写的开会比例。只取他亲口说的。
 *  @returns {{ meetingDate?: string, quorum?: string }} */
export function electionFacts(/** @type {string} */ said) {
  // “the nominating committee meeting is February 14” 不是选举那天。
  const day = [...said.matchAll(new RegExp(`\\b(?:annual (?:members?['’]?s? |owners?['’]? )?meeting|election(?: day)?)\\b(?: (?:is|will be|scheduled|set|held|for|on|planned)){1,4} (?:\\w+day,? )?(${MONTH})`, 'gi'))].at(-1)?.[1];
  const pct = said.match(/\bquorum\b[^.;?!]{0,60}?\b(\d{1,2})(?:\.\d+)? ?(?:%|percent)/i)?.[1] ?? said.match(/\b(\d{1,2})(?:\.\d+)? ?(?:%|percent)[^.;?!]{0,30}\bquorum\b/i)?.[1];
  return { ...(day ? { meetingDate: day } : {}), ...(pct ? { quorum: pct } : {}) };
}
