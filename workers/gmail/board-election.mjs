// 董事会选举：通知太晚、不能提名、选票委托书有疑问、不给选举记录（2026-12-17，语义近邻约 1,000 个帖子，一半没被覆盖）。
// 只引 2026-12-17 读过原文的加州 Civil Code §5105(a)(3)、§5115、§5125、§5145（law-notes.mjs 的 ELECTION_CA）；别的州不引条文，只问同样的问题。
// 信不留 [方括号]，没填的整句省掉；不替董事会算该涨多少会费。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { LAW_NOTES } from './law-notes.mjs';

export const ELECTION_DAYS = 14;
export const ELECTION_PROBLEMS = {
  notice: 'Little or no notice of the election',
  nomination: 'I could not run or nominate someone',
  ballots: 'I question how ballots or proxies were counted',
  records: 'The board will not share election records',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function boardElectionLetter({ problems = /** @type {string[]} */ ([]), item = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, ELECTION_DAYS);
  const has = (k) => problems.includes(k);
  const raised = [
    has('notice') && 'owners were given little or no notice of the election',
    has('nomination') && 'owners were not given a fair way to run or to nominate a candidate',
    has('ballots') && 'I have questions about how the ballots or proxies were counted',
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
    // 加州 ELECTION_CA；佛州 ELECTION_FL（§720.306，2026-12-18 读过原文，只管 HOA）。
    ...(LAW_NOTES.election[/** @type {'California' | 'Florida' | 'Texas'} */ (state)] ? ['', LAW_NOTES.election[/** @type {'California' | 'Florida' | 'Texas'} */ (state)]] : []),
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
