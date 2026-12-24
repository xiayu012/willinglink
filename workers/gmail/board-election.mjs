// 董事会选举：通知太晚、不能提名、选票委托书有疑问、不给选举记录（2026-12-17，语义近邻约 1,000 个帖子，一半没被覆盖）。
// 只引 2026-12-17 读过原文的加州 Civil Code §5105(a)(3)、§5115、§5125、§5145（law-notes.mjs 的 ELECTION_CA）；别的州不引条文，只问同样的问题。
// 信不留 [方括号]，没填的整句省掉；不替董事会算该涨多少会费。
// 读帖 2026-12-19：罢免会已经定了日子，却没人管投票（11zzzou、12dba83、12lhcz4 同一类：物业说“我是董事会请的”，不安排无记名选票和监票人；差几个人不够法定人数就散会）。
//   信只问谁来管、怎么投、差多少人怎么办；加州只提 §5100（罢免要无记名投票，2026-12-12 读过原文），监票人那条没读到官方原文，不引。业主自己办的投票算不算数，不下结论。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { LAW_NOTES } from './law-notes.mjs';
import { meetingReadyLetter } from './annual-meeting-ready.mjs';
import { standingLaw } from './election-standing.mjs';
import { overdueLetter } from './overdue-seats.mjs';
import { calendarLetter } from './election-calendar.mjs';

// 2026-12-23（Reddit 1fs6vw1）：通知发了、但卡着最短天数寄、只剩一天报名，信里却写“几乎没有通知”，和事实对不上，董事会一句“我们发了”就能顶回来。所以分成 notice（没通知）和 late（通知太晚）。
//   佛州、俄州的 HOA 和公寓是两部法。用户说了是哪一种（kind），就只印那一部；没说才两段都印。
export const ELECTION_DAYS = 14;
export const ELECTION_PROBLEMS = {
  overdue: 'Board terms have run out, and there was no election or only some of those seats are offered',
  notice: 'Little or no notice of the election',
  late: 'Notice came, but too late to run or to plan to attend',
  squeezed: 'Candidates signed up, but the committee or the ballots come so late that little time is left to reach owners',
  nomination: 'I could not run or nominate someone',
  ballots: 'I question how ballots or proxies were counted',
  records: 'The board will not share election records',
  recall: 'A vote to remove directors is coming and nobody will say who runs it',
  tossed: 'Votes were thrown out, or the result was set aside or will be run again',
  annual_meeting_coming_up: 'The annual meeting is coming up and I want the records, the seats and the count handled in the open',
  standing: 'They say I cannot run or vote because of open violations or a balance',
};
/** 本州的选举条文，按 HOA / 公寓只留对得上的那段。 @param {string} state @param {string} kind */
export function electionLaw(state, kind = '') {
  const text = /** @type {Record<string, string>} */ (LAW_NOTES.election)[state] || '';
  const [hoa, condo] = text.split('\n\nIf instead this is a condominium');
  if (!condo || !['hoa', 'condo'].includes(kind)) return text;
  return kind === 'hoa' ? hoa : `If this is a condominium${condo}`;
}
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const cap = (x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}.` : ''; };

/** 答复日：平常 7 天；会期更近就提前到开会前 3 天（已经不到 3 天就写“开会之前”）。day 不是能认的日子就按 7 天。 */
export function standingDue(day, today) {
  const usual = addDays(today, 7);
  const m = String(day).match(/^([A-Z][a-z]+)\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?$/);
  if (!m) return human(usual);
  const at = (y) => { const d = new Date(`${m[1]} ${m[2]}, ${y} 12:00 UTC`); return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10); };
  const year = Number(today.slice(0, 4));
  const meeting = m[3] ? at(m[3]) : [at(year), at(year + 1)].find((d) => d && d >= today) || '';
  if (!meeting || meeting < today) return human(usual);
  const before = addDays(meeting, -3);
  return before <= today ? '' : human(before < usual ? before : usual);
}

// 读帖 2026-12-23（r/fuckHOA jkabef）：选举前董事会给每个想参选的人开几页违规单，“有未整改的就不能参选、不能投票”；当场又说整改照片还没来得及看。
// 那位业主靠寄件回执和在场律师才上了选票。所以开会前就把“整改完了、凭哪条、谁来认定、没空看怎么算、有争议的票怎么放”写清。
// 本州条文在 election-standing.mjs；没有对得上的就不写法律。不说董事会是故意的。
export function standingLetter({ when = '', bar = '', open = '', done = '', item = '', state = '', kind = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const day = /\d/.test(when) && t(when).length <= 40 ? t(when).replace(/^on /i, '') : '';
  const money = bar === 'money';
  const due = standingDue(day, today);
  const law = standingLaw(state, kind).map((x) => x.law);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I want to run and vote in the election of directors${day ? ` on ${day}` : ''}. I have been told that ${money ? 'an unpaid balance' : 'open violations'} may keep me from doing so. Please settle this with me in writing before the meeting, not at it.`,
    ...(t(open) ? ['', `What was listed: ${cap(open)}`] : []),
    ...(t(done) ? [`What I have done: ${cap(done)}${money ? '' : ' I attach photos of the finished work.'}`] : []),
    ...(law.length ? ['', law.join('\n\n')] : []),
    '',
    `Please, ${due ? `by ${due}` : 'before the meeting'}:`,
    ...[
      'Confirm in writing that I may run and vote, and that my name will be on the ballot.',
      money
        ? 'If you say a balance still stands in the way, send me the itemized amount, what each charge is for, and exactly what I must pay and by when.'
        : 'If you say an item is still open, tell me which one, the rule and section it comes from, exactly what is left to do, and when you will look at it again before the meeting.',
      `Send me the provision that keeps an owner with ${money ? 'an unpaid balance' : 'an open violation'} from running or voting, and tell me who decides that and as of what date.`,
      'Use the same standard for every owner, including the current directors, and tell each owner you find ineligible, with the reason, before the meeting.',
      'If a question about anyone is still open on the day, let that person run and vote, write the objection in the minutes, and keep those ballots apart so the result can be checked either way.',
      ...(t(item) ? [asWritten(t(item))] : []),
    ].map((a, i) => `${i + 1}. ${a}`),
    ...(money ? [] : ['', 'If there is no time to review the finished work before the meeting, please treat it as done for this election. An owner should not lose a vote because a review is late.']),
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

// item 多半是个名词短语：“Answer in writing: the election of the grievance committee.” 读不通（2026-12-24 二十帖 1n5voi1）。
const asWritten = (x) => (/^(whether|how|when|why|what|who|which|if)\b|\?$/i.test(x) ? `Answer in writing: ${x}.` : `Tell me in writing about ${x}.`);

// 读帖 2026-12-23（r/HOA 16ppslg，加州 683 户）：写入候选人约 170 票对 40 票，监票人当场说“没人在会上提名，写入的不算”，票作废，也不肯报数；
// 选举规则第 5.4 条却明写允许写入候选人。后来改成重选，理由换了好几次。原来的信只会说“我对计票有疑问”，最硬的两样（自己的规则原文、票数）都没写进去。
// 所以单写一封：先保住选票，再要每个候选人的票数（作废的也要），再请他们拿规则原文解释。参加重选不等于承认第一次作废。
// 不说监票人或董事会是故意的，也不替他宣布谁当选；加州能去小额法庭（同一条第三款，2026-12-23 读过原文），写在 law-notes.mjs 那段里。
const QUOTES = /^["“”\s]+|["“”\s]+$/g;
export function tossedLetter({ item = '', when = '', votes = '', claimed = '', rule = '', state = '', kind = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, 7));
  const day = /\d/.test(when) && t(when).length <= 40 ? t(when).replace(/^on /i, '') : '';
  const words = String(rule || '').trim().replace(QUOTES, '');
  const law = electionLaw(state, kind);
  return [
    hoaName ? `To the Board of Directors, the manager and the inspector of elections, ${hoaName}` : 'To the Board of Directors, the manager and the inspector of elections',
    '',
    'Votes cast in our election of directors were not counted, or the result was set aside. I am asking for the count and for the rule behind that decision.',
    ...(t(votes) ? ['', `What owners understand the vote to have been: ${t(votes)}.`] : []),
    ...(t(claimed) ? [`The reason we were given: ${t(claimed)}.`] : []),
    ...(words ? [`Our own rules say: “${words}”`] : []),
    ...(law ? ['', law] : []),
    '',
    `Please, by ${due}:`,
    ...[
      'Keep every ballot, envelope, proxy, voter list and tally from that election, including the ones set aside, in the custody of the inspector of elections, and confirm in writing that nothing has been discarded.',
      'Send me the number of votes for each candidate, with the votes that were set aside shown separately.',
      `Send me the exact provision used to set votes aside, and tell me who decided it and when.${words ? ' If the provision quoted above allows those votes, please have the inspector count them and report the result.' : ''}`,
      'Give me a date and place to inspect the ballots, with secrecy kept.',
      `If a repeat election is held${day ? ` on ${day}` : ''}: send every owner a ballot listing every candidate, tell owners which proxies or links are valid and which are not, give all candidates the same space in anything the association sends, and publish the count for each candidate the same day.`,
      ...(t(item) ? [asWritten(t(item))] : []),
    ].map((a, i) => `${i + 1}. ${a}`),
    '',
    'Taking part in a repeat election does not mean I accept that the first one was void.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

export function boardElectionLetter({ problems = /** @type {string[]} */ ([]), item = '', when = '', bar = '', open = '', done = '', votes = '', claimed = '', rule = '', day: meetingDay = '', past = '', calendar = '', seats = '', last = '', expired = '', offered = '', said = '', running = '', state = '', kind = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  if (problems.includes('tossed')) return tossedLetter({ item, when, votes, claimed, rule, state, kind, hoaName, name, home, today });
  if (problems.includes('standing')) return standingLetter({ when, bar, open, done, item, state, kind, hoaName, name, home, today });
  if (problems.includes('overdue')) return overdueLetter({ item, when, last, expired, offered, said, rule, state, kind, hoaName, name, home, today });
  if (problems.includes('annual_meeting_coming_up')) return meetingReadyLetter({ item, day: meetingDay || when, past, seats, rule, hoaName, name, home });
  if (problems.includes('squeezed') && !problems.includes('recall')) {
    const day = [when, meetingDay].map((x) => (/\d/.test(x) && t(x).length <= 40 ? t(x).replace(/^on /i, '') : '')).find(Boolean) || '';
    return calendarLetter({ day, calendar: calendar || past, rule, item, law: electionLaw(state, kind), due: standingDue(day, today), state, kind, hoaName, name, home });
  }
  const due = addDays(today, ELECTION_DAYS);
  const has = (k) => problems.includes(k);
  // 只认真的日子（“April 19”）；AI 有时把一整句塞进来（“The recall meeting is in two weeks”），那就当没填。
  const day = /\d/.test(when) && t(when).length <= 40 ? t(when).replace(/^on /i, '') : '';
  if (has('recall')) return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am writing about the owners' vote on removing directors${day ? ` set for ${day}` : ''}. Owners on both sides need a vote they can trust, so please settle how it will be run before the day.`,
    ...(state === 'California' ? ['', 'In California, a vote to remove directors must be held by secret ballot (Civil Code §5100).'] : []),
    '',
    `Please tell all owners in writing${day ? ', well before that day' : `, by ${human(due)}`}:`,
    ...[
      'Who will run the vote and count the ballots, and how that person is independent of the board, the manager and the owners who asked for the vote.',
      'How and when ballots and proxies go out, how they are returned, and how secrecy is kept.',
      'How many owners must take part for the meeting to count, how many votes remove a director, and where the governing documents say so.',
      'What happens if too few owners take part: the date and the number needed for a second meeting.',
      'If directors are removed, how and when the seats are filled.',
      ...(problems.some((k) => k !== 'recall') ? ['The written election rules, and how owners can inspect the ballots, proxies and tally afterwards.'] : []),
    ].map((a, i) => `${i + 1}. ${a}`),
    '',
    'If the manager cannot arrange this, please tell us now who will, so that owners can agree on someone neutral in time.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
  const raised = [
    has('late') && 'notice of the election came so late that owners had little real chance to sign up as candidates or plan to attend',
    has('notice') && !has('late') && 'owners were given little or no notice of the election',
    has('nomination') && 'owners were not given a fair way to run or to nominate a candidate',
    has('ballots') && 'I have questions about how the ballots or proxies are being handled and counted',
    has('records') && 'election records have not been shared',
  ].filter(Boolean);
  const asks = [
    'The written election rules or procedure, and the name of the inspector of elections.',
    'The date by which nominations had to be made, how and when owners were told, and the full list of candidates.',
    'The date, time and place at which ballots are to be returned and counted.',
    ...(has('ballots') || has('records') ? ['The opportunity to inspect the ballots, proxies, voter list and tally for this election.'] : []),
    ...(item ? [`The board's answer on ${t(item)}, in writing.`] : []),
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the board to run the election of directors openly and fairly${raised.length ? `: ${raised.join('; ')}` : ''}.`,
    // 加州 ELECTION_CA；佛州 ELECTION_FL（§720.306，只管 HOA）和公寓那段，按 kind 选。
    ...(electionLaw(state, kind) ? ['', electionLaw(state, kind)] : []),
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
