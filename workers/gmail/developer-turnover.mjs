// 开发商还控制着 HOA、业主想接手（2026-12-17，语义近邻约 1,700 个帖子「业主怎么组织起来管自己的社区」，一半没被覆盖）。
// 不引法条（没读过各州移交条文，也不知道每个社区的章程怎么写）：只要求开发商书面说明移交的安排，并索要业主有权看的基本文件。
// 信不留 [方括号]，没填的整句省掉；不指控、不威胁。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const TURNOVER_DAYS = 14;
export const TURNOVER_PROBLEMS = {
  control: 'The developer still controls the board',
  noboard: 'There is no board or owners meeting yet',
  promised: 'Promised amenities are not finished',
  records: 'Owners are not shown the budget or records',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function developerTurnoverLetter({ problems = /** @type {string[]} */ ([]), since = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, TURNOVER_DAYS);
  const has = (k) => problems.includes(k);
  const raised = [
    has('control') && 'the developer still appoints or controls the board',
    has('noboard') && 'we have not had an owners meeting or an elected board',
    has('promised') && 'some of the amenities promised to buyers are not finished',
    has('records') && 'owners have not been shown the budget or the association records',
  ].filter(Boolean);
  const asks = [
    'The date, or the conditions in the governing documents, at which the developer will hand control of the association to the owners, and the date of the first owners meeting.',
    'The names of the current directors and who appointed each of them.',
    'The current annual budget, the reserve account balance, and the most recent financial statement.',
    'A copy of the recorded declaration, the bylaws and any amendments.',
    ...(has('promised') ? ['The schedule for completing the amenities promised to buyers.'] : []),
  ];
  return [
    hoaName ? `To the developer and the manager, ${hoaName}` : 'To the developer and the manager',
    '',
    `I am an owner${hoaName ? ` in ${t(hoaName)}` : ''}${since ? ` since ${t(since)}` : ''}. I am asking for a clear plan to hand the association over to the owners${raised.length ? `, because ${raised.join('; ')}` : ''}.`,
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    `If I do not have a written answer by ${human(addDays(today, 30))}, I will send this letter to the other owners and ask them to sign a joint request with me.`,
    '',
    'Several owners would like to take part in the handover. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
