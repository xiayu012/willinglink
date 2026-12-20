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
  minutes: 'The board does not share minutes',
  nominutes: 'A meeting was held but no minutes were taken',
  outside: 'The board decides things without a meeting',
  committee: 'A design review or spending committee meets without owners',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function openMeetingsLetter({ problems = /** @type {string[]} */ ([]), since = '', when = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, MEETING_DAYS);
  const law = /** @type {Record<string, string>} */ (LAW_NOTES.open_meetings)[state] || '';
  const has = (k) => problems.includes(k);
  const raised = [
    has('none') && 'I do not know of any board meeting held recently',
    has('notice') && 'owners are not given notice of board meetings',
    has('closed') && 'owners are not allowed to attend or speak',
    has('removed') && `I was removed, muted or locked out of the meeting${t(when) ? ` on ${t(when).replace(/^on /i, '')}` : ''}`,
    has('minutes') && 'minutes are not shared',
    has('nominutes') && `a meeting was held${since ? ` (${t(since)})` : ''} and I understand no minutes were taken`,
    has('outside') && 'decisions seem to be made without a meeting',
    has('committee') && 'a committee that decides requests or spending meets without owners',
  ].filter(Boolean);
  const asks = [
    ...(has('removed') ? ['The reason I was removed or kept out, who decided it, and the rule it rests on. Please keep any recording, chat and attendance log of that meeting, and confirm in writing that I will be admitted to the next one and how to join.'] : []),
    'The date, time and place of the next board meeting, with its agenda, and how owners will be notified of it.',
    'Confirmation, in writing, that owners may attend the open part of board meetings and speak at them.',
    has('nominutes')
      ? 'Written confirmation of whether minutes were kept for that meeting, and, if none were, copies of every other record of it: the notice, the sign-in or attendance list, the ballots or vote count, any recording and any presentation shown.'
      : `The minutes of the board meetings held in the last 12 months${since ? ` (I understand this has been going on since ${t(since)})` : ''}, or a statement that no meetings were held.`,
    'The schedule of regular board meetings for the coming year.',
    ...(has('committee') ? ['The meeting dates and minutes of the architectural or other committee that decides owners\' requests or spends association money, and how owners can attend.'] : []),
    ...(has('outside') ? ['A list of the decisions the board made since then, and the date of the meeting at which each was made.'] : []),
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the board to hold, notice and open its meetings as the rules require${raised.length ? `: ${raised.join('; ')}` : ''}.`,
    ...(law ? ['', law] : []),
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    // 2026-12-18 jimmy：信里写明后果。开会的事全体业主都有份：不答复就发给所有业主、征集召开特别会议的签名。
    `If I have no answer by ${human(due)}, I will send this letter to the other owners and start collecting signatures to call a special meeting of the owners.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
