// 协会要花大钱做工程（屋顶、外墙、管道……），业主想先看合同、报价、承包商资质和进度付款（2026-12-17，语义聚类“审查维修估价和承包商”约 250 个帖子）。
// 不引法条（各州对招标、特别摊派前的披露要求不同，没读过）：信只要求董事会和物业书面提供合同和范围、收到的报价和选择理由、
// 承包商的执照和保险证明、工程师报告、付款进度和留置权放弃书、保修，并请求在动工或收费前开一次业主说明会。信不指控，不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const PROJECT_DAYS = 14;
export const PROJECT_ASKS = {
  contract: 'The contract and the scope of work',
  bids: 'The bids and why this contractor was chosen',
  license: 'The contractor\'s license and insurance',
  engineer: 'The engineer\'s or inspector\'s report',
  payments: 'The payment schedule and lien waivers',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const LINES = {
  contract: 'A copy of the signed contract with the scope of work, the price and the schedule, and any change orders.',
  bids: 'The bids the association received, the names of the bidders, and how the board chose this contractor.',
  license: "A copy of the contractor's license and its certificate of insurance showing the association as an insured.",
  engineer: 'The engineer\'s, architect\'s or inspector\'s report and the estimate that the project is based on.',
  payments: 'The payment schedule, what has been paid so far, and the lien waivers received from the contractor and its subcontractors.',
};

/** AI 常把整段经过填进“什么工程”，接在“understand the …”后面读不通（2026-12-23 实测：the dig out and deepen three ponds…）。短名词照旧，长句或动词开头的单独成句。 */
const opening = (/** @type {string} */ project, /** @type {string} */ cost) => {
  const p = t(project);
  const c = t(cost) && !p.includes(t(cost).replace(/^about\s+/i, '')) ? t(cost) : '';
  if (p.length <= 60 && !/[(;]|^(?:dig|replac(?:e|ing)|repair(?:ing)?\s|fix|build|install|remov(?:e|ing)|deepen|repav(?:e|ing)|rebuild)\b/i.test(p)) return `I am an owner and I would like to understand the ${p.replace(/^the\s+/i, '') || 'work'} the association is planning${c ? `, which I understand will cost about ${c.replace(/^about\s+/i, '')}` : ''}.`;
  return `I am an owner, and I am writing about a project the association is planning: ${p}.${c ? ` I understand it will cost about ${c.replace(/^about\s+/i, '')}.` : ''}`;
};

// 政府部门要求做的工程（2026-12-23，r/HOA 15u8x2b：170 户，县里说三个蓄水塘浅了 12 英寸，不修就代修再收费；说明会当场投票，53 万一次收齐）。
// 追究董事会或物业没保养，赢了也多半是业主自己出钱；真正能让账单变小的是：县里到底要求什么、最少做多少、能不能宽限、能不能分年付。
// 所以董事会那封多问四条，另给政府部门一封。县里“代修再分摊”听着像威胁，可是分很多年付，未必比一次交清差，信里就这样问。
// 政府部门是小区以外的人：那封不出现 FretGone，也不抄送我们；写明只代表自己，不替协会说话，也不拦安全工程。
const the = (/** @type {string} */ agency) => t(agency).replace(/^(?!the\b|our\b|[A-Z])/, 'the ');
const AGENCY_LINES = (/** @type {string} */ who) => [
  `The notice, order or report from ${who}, the permit or standard the work has to meet, and any deadline.`,
  `Every other way to meet it that the association raised with ${who}, such as more time, less work or doing it in stages, and the answer it got.`,
  `The ways to pay besides one lump sum, with the cost per home for each: installments, a loan, or ${who} doing the work and billing it over time.`,
  'The plan and yearly cost to keep it maintained, so that owners do not pay for this twice.',
];
const VOTED = 'The notice sent before the vote, everything owners were given with it, the result, and the provision that sets who votes and how many votes it takes.';

export function agencyLetter({ agency = '', project = '', cost = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  if (!t(agency)) return '';
  const p = t(project);
  return [
    'Hello,',
    '',
    `I own a home${t(home) ? ` at ${t(home)}` : ''}${t(hoaName) ? ` in ${t(hoaName)}` : ''}. Our association told owners that your office requires this work: ${p || 'a repair in our community'}.${t(cost) && !p.includes(t(cost)) ? ` Owners are being asked to pay about ${t(cost).replace(/^about\s+/i, '')}.` : ''} I am writing for myself, not for the association, so that I understand what is required.`,
    '',
    `Please tell me, by ${human(addDays(today, PROJECT_DAYS))} if you can:`,
    '1. What notice, order or report did your office send the association? Please send me a copy, with the permit or standard it is based on.',
    '2. What is the deadline, and what happens after it? Can the association ask for more time or appeal, and by what date?',
    '3. What is the least work that would meet the requirement? Has your office accepted or turned down any other plan?',
    '4. If your office did the work and billed the homes, what would each home pay, and over how many years?',
    '5. Is there any program that shares the cost or lends the money?',
    '',
    'I am not asking you to delay anything needed for safety.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

export function projectOversightLetter({ agency = '', voted = false, project = '', asks = /** @type {string[]} */ ([]), cost = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, PROJECT_DAYS);
  // 合同、报价、承包商执照和保险一定要；工程师报告和付款进度在业主勾了或什么都没勾时才加。
  const picked = Object.keys(LINES).filter((k) => ['contract', 'bids', 'license'].includes(k) || asks.length === 0 || asks.includes(k));
  const lines = [...picked.map((k) => LINES[k]), 'The warranty on the work and who is responsible if it fails.', ...(t(agency) ? AGENCY_LINES(the(agency)) : []), ...(voted ? [VOTED] : []), 'The date of the board meeting at which the project, the cost and any special assessment will be explained to owners.'];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `${opening(project, cost)} Owners will pay for it, so I would like to see the basic documents first.`,
    '',
    `Please send me, by ${human(due)}:`,
    ...lines.map((a, i) => `${i + 1}. ${a}`),
    '',
    'Please let owners ask questions before the work starts or any new charge is billed.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
