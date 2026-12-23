// 董事会不开会、不通知、不让业主旁听、不给会议记录（2026-12-17，覆盖地图：语义近邻里这类帖子很多，
// 现有“召开特别会议”解决不了“董事会该公开开会却不开”）。业主写给董事会和物业：请按规则开会、通知、公开、给记录。
// 只写读过原文的条文：加州 Civil Code §§4910(a)、4920(a)(d)、4925、4950(a)（2026-12-17，law-notes.mjs 的 MEETINGS_CA）；
// 佛州 Fla. Stat. §720.303(2)(a)(b)(c)1、(4)(a)6、(5)(a)（2026-12-18 读自 leg.state.fl.us，该页标到 ch. 2026-14；MEETINGS_FL）。佛州公寓适用的是 chapter 718，没读过，信里只说“如果是 chapter 720 的 HOA”。
// 委员会：佛州 §720.303(2)(a) 明文覆盖审批建筑申请或决定花钱的委员会；AZ、VA、WA 的同类条文见 law-notes（2026-12-19）。
// 别的州一律不引条文（没读过）：信只要求书面说明会议安排、通知方式、业主能否旁听发言、最近 12 个月的会议记录。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { LAW_NOTES } from './law-notes.mjs';

export const MEETING_DAYS = 14;
export const MEETING_PROBLEMS = {
  none: 'The board is not holding meetings',
  notice: 'The board does not give notice of its meetings',
  closed: 'Owners are not allowed to attend or speak',
  removed: 'I was removed, muted or locked out of a meeting',
  muted: 'Owners can listen but are muted or cannot ask questions',
  minutes: 'The board does not share minutes',
  nominutes: 'A meeting was held but no minutes were taken',
  outside: 'The board decides things without a meeting',
  committee: 'A design review or spending committee meets without owners',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

// 董事会关门多半不是要藏东西，是怕会开成吵架（1dcktqp：两任主席都说“不想让闹事的人搞乱”）。光要求开放，它照样说不；
// 所以把它担心的事当真，直接给一套能点头的开法：先收问题、限时、同一套规矩管所有人、该关门谈的照旧关门谈。只请它试一次。
// 有法条要求开放的州，不说“试一次再决定”：那是把业主已有的权利让出去。
const FORMAT = (/** @type {string} */ reason, /** @type {boolean} */ law) => [
  reason ? `The reason given for keeping meetings closed is this: ${reason}. That concern can be met without closing the meeting. I propose this format:` : 'If the worry is that an open meeting would get out of hand, I propose this format:',
  '- Owners send questions a few days ahead, and the board answers them first.',
  '- Then there is a 30-minute question period, two minutes for each owner, with the same limit for everyone.',
  '- One person who is not in the argument runs the clock. After one warning, someone who keeps interrupting can be muted or asked to leave.',
  '- Legal advice, staff matters and one owner\'s fine or account stay in a closed session.',
  law ? 'This is only about how the question period runs. It does not replace what the law above requires.' : 'Please try it at the next meeting, in person or online, and then decide whether to keep it.',
];

/** 每一户的事：请邻居一起签。只写大家共有的请求，不写谁的不是。 */
export const openMeetingsJointItems = (/** @type {string[]} */ problems = []) => [
  'Hold board meetings that owners may attend, and send every owner the date and the agenda ahead of time',
  'Give owners a question period with a time limit that is the same for everyone, starting with questions sent in ahead',
  ...(problems.includes('muted') || problems.includes('removed') ? ['At online meetings, let owners unmute to speak in turn'] : []),
  'Share the minutes of each meeting with all owners',
];

export function openMeetingsLetter({ problems = /** @type {string[]} */ ([]), since = '', when = '', reason = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, MEETING_DAYS);
  const law = /** @type {Record<string, string>} */ (LAW_NOTES.open_meetings)[state] || '';
  const has = (k) => problems.includes(k);
  // 说得长的（“一年只剩一次网上会”）是一件事，不是一个时间：单独成句，别塞进 since 后面的括号（2026-12-23，1dcktqp）。
  const story = t(since).split(/\s+/).length > 6 && !has('nominutes') ? t(since) : '';
  const from = story ? '' : t(since);
  const raised = [
    has('none') && 'I do not know of any board meeting held recently',
    has('notice') && 'owners are not given notice of board meetings',
    has('closed') && 'owners are not allowed to attend or speak',
    has('removed') && `I was removed, muted or locked out of the meeting${t(when) ? ` on ${t(when).replace(/^on /i, '')}` : ''}`,
    has('muted') && 'owners can listen but are muted or cannot ask questions',
    has('minutes') && 'minutes are not shared',
    has('nominutes') && `a meeting was held${since ? ` (${t(since)})` : ''} and I understand no minutes were taken`,
    has('outside') && 'decisions seem to be made without a meeting',
    has('committee') && 'a committee that decides requests or spending meets without owners',
  ].filter(Boolean);
  const asks = [
    ...(has('removed') ? ['The reason I was removed or kept out, who decided it, and the rule it rests on. Please keep any recording, chat and attendance log of that meeting, and confirm in writing that I will be admitted to the next one and how to join.'] : []),
    'The date, time and place of the next board meeting, with its agenda, and how owners will be notified of it.',
    'Confirmation, in writing, that owners may attend the open part of board meetings and speak at them.',
    ...(has('muted') ? ['Confirmation that at the next owners\' meeting owners can ask questions and be heard by everyone, and that questions sent in ahead will be read out and answered.'] : []),
    has('nominutes')
      ? 'Written confirmation of whether minutes were kept for that meeting, and, if none were, copies of every other record of it: the notice, the sign-in or attendance list, the ballots or vote count, any recording and any presentation shown.'
      : `The minutes of the board meetings held in the last 12 months${from ? ` (I understand this has been going on since ${from})` : ''}, or a statement that no meetings were held.`,
    'The schedule of regular board meetings for the coming year.',
    ...(has('committee') ? ['The meeting dates and minutes of the architectural or other committee that decides owners\' requests or spends association money, and how owners can attend.'] : []),
    ...(has('outside') ? ['A list of the decisions the board made since then, and the date of the meeting at which each was made.'] : []),
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the board to hold its meetings, tell owners about them and open them to owners${law ? ', as the rules require' : ''}${raised.length ? `: ${raised.join('; ')}` : ''}.`,
    ...(story ? [`${/^(i|my|we|our|the|they|it|board|owners?|all|there|since|for|in|at|now|after|this|these|only|a|an|one)\b/i.test(story) ? '' : 'What has happened: '}${story.charAt(0).toUpperCase()}${story.slice(1)}.`] : []),
    ...(law ? ['', law] : []),
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    ...(t(reason) || has('closed') || has('muted') ? ['', ...FORMAT(t(reason), Boolean(law))] : []),
    '',
    // 2026-12-18 jimmy：信里写明后果。开会的事全体业主都有份：不答复就发给所有业主、征集召开特别会议的签名。
    `If I have no answer by ${human(due)}, I will send this letter to the other owners and start collecting signatures to call a special meeting of the owners.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
