// 董事会没经业主投票就改规则、改章程，或规则怎么通过的说不清（2026-12-17，语义聚类“章程修订”“没有投票的新规则”约 400 个帖子）。
// 不引“要不要业主投票”的法条（各州不同，没读过）；只有选了州、且该州规则要先登记或先发给业主才算数时，引那一条（rules-recorded.mjs，2026-12-23）。信只要求董事会书面提供这条规则或修订的完整文本、
// 通过的会议或选票的日期、会议通知、投票结果和法定人数、已登记的副本，并在出示前暂缓按它处罚。信不指控，不留 [方括号]，没填的整句省掉。
// 读帖 2026-12-23（r/HOA 1qzue6i，加州 28 户，自家度假屋从不出租）：新董事会只是口头说“你不在，除了子女、兄弟姐妹、父母谁都不许住”，拿不出条文，还准备改章程。
// 这时没有“怎么通过的”可问，要问的是“现在凭哪条”，没有就请书面确认现在并不禁止；要改，先把草案给全体看、按需要的票数投。邻居可以一起签。
// 不断言这条规矩违法：章程真改成了就另说。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { ruleFiling } from './rules-recorded.mjs';

export const RULES_DAYS = 14;
export const RULES_PROBLEMS = {
  novote: 'No owner vote was held',
  nonotice: 'Owners were not told in advance',
  unclear: 'I do not know how it was adopted',
  unrecorded: 'I cannot find a recorded copy',
  told: 'I was only told about it; nobody has shown me anything in writing',
  planned: 'It is not in force yet: they plan to adopt it or put it to a vote',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

/** @param {{ rule: string, facts: string, told: boolean, planned: boolean, law: string, hoaName: string, name: string, home: string, due: string }} o */
function toldLetter({ rule, facts, told, planned, law, hoaName, name, home, due }) {
  const asks = [
    ...(told ? [
      'Send me the exact provision, with its section number, that restricts this today.',
      'If there is no such provision, confirm in writing that nothing in the governing documents forbids it now.',
      'Until you have sent me the provision, please do not fine me or take other action over it.',
    ] : []),
    ...(planned ? [
      'If the association wants such a rule, send every owner the proposed wording and the reason for it before anything is decided.',
      'Tell owners whether it would be a board rule or an amendment to the recorded declaration, how many votes it needs, and when and how owners will vote or comment.',
      'Say how it would apply to every home in the same way, and to owners who have relied on the present documents.',
    ] : []),
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `${told ? 'I have been told about a restriction that I have not been shown in writing' : 'I understand the association is considering a new restriction'}: ${rule ? t(rule) : 'the new rule'}.`,
    ...(t(facts) ? [`The facts: ${t(facts)}.`] : []),
    '',
    `Please, by ${due}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...(law ? ['', law] : []),
    '',
    'I would like this letter placed in the records of the next board meeting. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
/** 邻居可以一起签的几条：只在规矩还没生效、准备要改时出。 @param {string} rule @param {string[]} problems */
export const plannedJointItems = (rule, problems) => (problems.includes('planned') ? [
  `Before anything is decided on this restriction, send every owner the proposed wording and the reason for it: ${t(rule) || 'the new rule'}.`,
  'Tell owners whether it would be a board rule or an amendment to the declaration, how many votes it needs, and when and how owners will vote.',
  'Until it is properly adopted, do not enforce it against any home.',
] : []);

export function rulesVoteLetter({ rule = '', adoptedOn = '', problems = /** @type {string[]} */ ([]), facts = '', hoaName = '', name = '', home = '', state = '', condo = false, today = fineToday() }) {
  const due = addDays(today, RULES_DAYS);
  const has = (k) => problems.includes(k);
  const filing = ruleFiling(state, condo);
  const proof = filing ? filing.ask('this rule').replace(/^./, (c) => c.toUpperCase()) : '';
  if (has('told') || has('planned')) return toldLetter({ rule, facts, told: has('told'), planned: has('planned'), law: filing?.law ?? '', hoaName, name, home, due: human(due) });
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
