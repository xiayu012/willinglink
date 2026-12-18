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

export function projectOversightLetter({ project = '', asks = /** @type {string[]} */ ([]), cost = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, PROJECT_DAYS);
  // 合同、报价、承包商执照和保险一定要；工程师报告和付款进度在业主勾了或什么都没勾时才加。
  const picked = Object.keys(LINES).filter((k) => ['contract', 'bids', 'license'].includes(k) || asks.length === 0 || asks.includes(k));
  const lines = [...picked.map((k) => LINES[k]), 'The warranty on the work and who is responsible if it fails.', 'The date of the board meeting at which the project, the cost and any special assessment will be explained to owners.'];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am an owner and I would like to understand the ${project ? t(project) : 'work'} the association is planning${cost ? `, which I understand will cost about ${t(cost)}` : ''}. Owners will pay for it, so I would like to see the basic documents first.`,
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
