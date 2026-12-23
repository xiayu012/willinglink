// 董事会没经业主投票就改规则、改章程，或规则怎么通过的说不清（2026-12-17，语义聚类“章程修订”“没有投票的新规则”约 400 个帖子）。
// 不引“要不要业主投票”的法条（各州不同，没读过）；只有选了州、且该州规则要先登记或先发给业主才算数时，引那一条（rules-recorded.mjs，2026-12-23）。信只要求董事会书面提供这条规则或修订的完整文本、
// 通过的会议或选票的日期、会议通知、投票结果和法定人数、已登记的副本，并在出示前暂缓按它处罚。信不指控，不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { ruleFiling } from './rules-recorded.mjs';

export const RULES_DAYS = 14;
export const RULES_PROBLEMS = {
  novote: 'No owner vote was held',
  nonotice: 'Owners were not told in advance',
  unclear: 'I do not know how it was adopted',
  unrecorded: 'I cannot find a recorded copy',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function rulesVoteLetter({ rule = '', adoptedOn = '', problems = /** @type {string[]} */ ([]), hoaName = '', name = '', home = '', state = '', condo = false, today = fineToday() }) {
  const due = addDays(today, RULES_DAYS);
  const has = (k) => problems.includes(k);
  const filing = ruleFiling(state, condo);
  const proof = filing ? filing.ask('this rule').replace(/^./, (c) => c.toUpperCase()) : '';
  const raised = [
    has('novote') && 'I do not know of any owner vote on it',
    has('nonotice') && 'owners were not told about it beforehand',
    has('unclear') && 'I do not know how it was adopted',
    has('unrecorded') && 'I cannot find a recorded copy',
  ].filter(Boolean);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    // 规则这一栏常是一整句话：放在冒号后面，怎么写都通顺（2026-12-22 两次印出拼坏的开头）。
    `I am asking how this rule was adopted: ${rule ? t(rule) : 'the new rule'}.${adoptedOn ? ` I understand that was around ${t(adoptedOn)}.` : ''}${raised.length ? ` ${raised.join('; ').replace(/^./, (c) => c.toUpperCase())}.` : ''}`,
    '',
    `Please send me, by ${human(due)}:`,
    '1. The full text of the rule or amendment as adopted.',
    '2. The date and the meeting or ballot at which it was adopted, and the notice that was sent to owners before it.',
    '3. The result of the vote: how many votes were needed, how many were cast, and how they were counted.',
    '4. The provision of the governing documents that allows it to be adopted this way.',
    filing?.kind === 'record' ? `5. ${proof}, and a copy as filed.` : '5. The recorded copy, if it has been recorded, with the recording number and date.',
    ...(filing?.kind === 'sent' ? [`6. ${proof}.`] : []),
    ...(filing ? ['', filing.law] : []),
    '',
    'Until I have these, I ask the association not to enforce it against me. I would also like this letter placed in the records of the next board meeting.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
