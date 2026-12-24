// 董事会没经业主投票就改规则、改章程，或规则怎么通过的说不清（2026-12-17，语义聚类“章程修订”“没有投票的新规则”约 400 个帖子）。
// 不引“要不要业主投票”的法条（各州不同，没读过）；只有选了州、且该州规则要先登记或先发给业主才算数时，引那一条（rules-recorded.mjs，2026-12-23）。信只要求董事会书面提供这条规则或修订的完整文本、
// 通过的会议或选票的日期、会议通知、投票结果和法定人数、已登记的副本，并在出示前暂缓按它处罚。信不指控，不留 [方括号]，没填的整句省掉。
// 读帖 2026-12-23（r/HOA 1qzue6i，加州 28 户，自家度假屋从不出租）：新董事会只是口头说“你不在，除了子女、兄弟姐妹、父母谁都不许住”，拿不出条文，还准备改章程。
// 这时没有“怎么通过的”可问，要问的是“现在凭哪条”，没有就请书面确认现在并不禁止；要改，先把草案给全体看、按需要的票数投。邻居可以一起签。
// 不断言这条规矩违法：章程真改成了就另说。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { ruleFiling } from './rules-recorded.mjs';
import { homeChoiceLaw } from './home-choice.mjs';
import { petitionLaw } from './spending-notice.mjs';

export const RULES_DAYS = 14;
export const RULES_PROBLEMS = {
  novote: 'No owner vote was held',
  nonotice: 'Owners were not told in advance',
  unclear: 'I do not know how it was adopted',
  unrecorded: 'I cannot find a recorded copy',
  told: 'I was only told about it; nobody has shown me anything in writing',
  planned: 'It is not in force yet: they plan to adopt it or put it to a vote',
  noquorum: 'Too few owners came to the owners\' meeting, and the board said it could decide by itself',
  papers: 'It was not in the documents I was given when I bought my home',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

/** @param {{ rule: string, facts: string, told: boolean, planned: boolean, law: string, hoaName: string, name: string, home: string, due: string, service: boolean, line: string }} o */
function toldLetter({ rule, facts, told, planned, law, hoaName, name, home, due, service, line, state = '', condo = false }) {
  // 还只是打算时，业主有一个逼它上议程的手段（佛州 20% 联名，2026-12-24 二十帖 997zis）。房子种类没认出是公寓时写明只管 720 章。
  const petition = planned && !service ? petitionLaw({ state, condo }) : '';
  const asks = service ? SERVICE_ASKS : [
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
    `${service ? 'The board or manager has told me what I may do about a company I hired and pay for my own home' : told ? 'I have been told about a restriction that I have not been shown in writing' : 'I understand the association is considering a new restriction'}: ${rule ? t(rule) : 'the new rule'}.`,
    ...(t(facts) ? [`The facts: ${t(facts)}.`] : []),
    // 对方指着的那句原话摆出来，请他指出是哪几个字管到业主自己签的合同；不替他下结论。
    ...(t(line) ? ['', `The words I was pointed to are: "${t(line).replace(/^["“]+|["”]+$/g, '')}." ${service ? 'I read them as being about contracts the association makes for the community. If you read them as covering what an owner buys for their own home, please tell me which words do that.' : 'If you read them as covering this, please tell me which words do that.'}`] : []),
    '',
    `Please, by ${due}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...(law ? ['', law] : []),
    ...(petition ? ['', `${condo ? '' : 'If we are a homeowners association under Florida Statutes chapter 720: '}${petition} If this is not answered, I will ask other owners to sign such a petition.`] : []),
    '',
    'I would like this letter placed in the records of the next board meeting. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
// 自己花钱请的公司，被要求退掉：先问凭哪条；也把董事会可能担心的事（车多、吵、垃圾桶）摆上桌，要统一就先把价钱和退约的钱说清楚。
const SERVICE_ASKS = [
  'Send me the section of the declaration, the bylaws or an adopted rule that stops an owner from choosing and paying a company for their own home.',
  'If there is none, confirm in writing that owners may keep the service they have.',
  'If something about this service causes a problem for others, such as extra trucks, noise or containers left out, tell me what it is, so that we can fix that. A shared pickup day may be enough.',
  'If the board wants every home to use one company, first send all owners the price, what is included, how long it lasts, and who pays what an owner loses by ending a contract early.',
  'Until I have your answer, please do not fine me, turn the company away or ask it to stop serving my home.',
];
/** 自己请公司的几户一起签：凭哪条，加上一起要个价。人多了董事会才有东西可谈，业主也才拿得到好价钱。 */
export const serviceJointItems = [
  'Show owners the written provision that stops an owner from choosing and paying a company for their own home, or confirm that there is none.',
  'Until then, let owners keep the service they already pay for.',
  'Before anyone is asked to switch, get written prices for every home that wants this service, with one shared service day, and send them to all owners.',
];
/**
 * 向那家公司要一个全小区的价：一家公司、一个收集日、大家都便宜，董事会担心的车多和吵也没了，这件事才有地方落（1atib6i）。
 * 只问价，不签约、不替协会答应。写给小区外的公司，不提我们自己，也不把和董事会的争执告诉它。
 */
export function groupQuoteLetter({ company = '', trade = '', homes = '', hoaName = '', name = '', home = '', contact = '', today = fineToday() }) {
  const n = t(homes);
  return [
    t(company) ? `To ${t(company)},` : 'Hello,',
    '',
    `I live ${hoaName ? `in ${t(hoaName)}` : 'in a community with shared streets and parking'}${home ? `, at ${t(home)}` : ''}. ${n ? `About ${/^\d+$/.test(n) ? `${n} homes` : n} here would like` : 'Several homes here would like'} ${trade ? `the same service: ${t(trade)}` : 'the service you provide'}. Please send me a written price for doing it for all of us together.`,
    '',
    `Please include, by ${human(addDays(today, RULES_DAYS))}:`,
    '1. The price per home each month, and how it changes if more homes join.',
    '2. Whether you can serve all of us on one day, and which day.',
    '3. How long the price holds, how long the contract runs, and what it costs to leave early.',
    '4. Whether you would bill each home separately or the association once, and the price for each way.',
    '5. What happens to homes that already have a contract with you.',
    '',
    'This is a request for a price, not an order. I will share your answer with the owners and the board.',
    ...(name || contact ? ['', ...[t(name), t(contact)].filter(Boolean)] : []),
  ].join('\n');
}
/** 邻居可以一起签的几条。只是口头说的、还不知道有没有条文的不出。 @param {string} rule @param {string[]} problems */
export const plannedJointItems = (rule, problems, service = false) => (service ? serviceJointItems : problems.includes('planned') ? [
  `Before anything is decided on this restriction, send every owner the proposed wording and the reason for it: ${t(rule) || 'the new rule'}.`,
  'Tell owners whether it would be a board rule or an amendment to the declaration, how many votes it needs, and when and how owners will vote.',
  'Until it is properly adopted, do not enforce it against any home.',
] : t(rule) && !problems.includes('told') ? [
  // 2026-12-23（1xk9fbn）：已经生效的规矩管的是每一户，原来只有还没生效的才能一起签。
  `Send every owner the text of this rule, how it was adopted and the section that allows it: ${t(rule)}.`,
  'Tell owners what problem the rule is meant to solve, and put it on the agenda of the next open board meeting, so that owners can speak about it.',
  'Until then, do not enforce it against any home.',
] : []);

export function rulesVoteLetter({ rule = '', adoptedOn = '', problems = /** @type {string[]} */ ([]), facts = '', hoaName = '', name = '', home = '', state = '', condo = false, service = false, inside = false, line = '', today = fineToday() }) {
  const due = addDays(today, RULES_DAYS);
  const has = (k) => problems.includes(k);
  const filing = ruleFiling(state, condo);
  const proof = filing ? filing.ask('this rule').replace(/^./, (c) => c.toUpperCase()) : '';
  // 自己请的公司或自己家里的事：讲的是协会的规矩能不能管到这里，不是规矩登没登记。
  const mine = homeChoiceLaw({ state, condo, service, inside });
  if (service || has('told') || has('planned')) return toldLetter({ rule, facts, told: has('told'), planned: has('planned'), service, line, state, condo, law: mine || (service ? '' : filing?.law ?? ''), hoaName, name, home, due: human(due) });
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
    `${filing?.kind === 'sent' ? 7 : 6}. What problem the rule is meant to solve, and the date of an open board meeting where owners can speak about it and ask for something narrower.`,
    ...(mine ? ['', mine] : []),
    ...(filing ? ['', filing.law] : []),
    '',
    'Until I have these, I ask the association not to enforce it against me. I would also like this letter placed in the records of the next board meeting.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
