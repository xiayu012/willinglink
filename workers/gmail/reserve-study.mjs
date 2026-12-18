// 业主要董事会做储备金研究、公布预算和储备金计划（2026-12-17，语义近邻约 1,300 个帖子，一半以上没被现有功能覆盖）。
// 只引读过原文的条文：加州 Civil Code §5550、§5300（2026-12-17，law-notes.mjs 的 RESERVES_CA）；佛州 Fla. Stat. §720.303(6)(a)–(f)（2026-12-18 读自 leg.state.fl.us，
// 该页标到 ch. 2026-14，RESERVES_FL；佛州公寓适用 chapter 718，没读过，信里写成“如果是 chapter 720 的 HOA”）。别的州不引条文，只问同样的问题。
// 信不留 [方括号]，没填的整句省掉；不替董事会算该涨多少会费。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { LAW_NOTES } from './law-notes.mjs';

export const RESERVE_DAYS = 14;
export const RESERVE_ASKS = {
  study: 'No current reserve study',
  plan: 'No reserve funding plan',
  budget: 'The budget is not shared',
  repairs: 'Needed repairs are put off',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function reserveStudyLetter({ problems = /** @type {string[]} */ ([]), item = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, RESERVE_DAYS);
  const has = (k) => problems.includes(k);
  const raised = [
    has('study') && 'I do not know of a current reserve study',
    has('plan') && 'I have not seen a reserve funding plan',
    has('budget') && 'the budget has not been shared with owners',
    has('repairs') && 'repairs the community needs are being put off',
  ].filter(Boolean);
  const asks = [
    'The date of the most recent reserve study, and a copy of it, or a statement that none has been done.',
    'The current reserve funding plan and the current balance of the reserve account.',
    'The current annual budget, and the date the board adopted it.',
    ...(item ? [`The board's decision on ${t(item)}, and the date and the meeting at which it was made.`] : []),
    'The date of the next board meeting at which the reserve study and the budget will be discussed.',
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the board to plan for the community's major repairs and share its reserve information${raised.length ? `: ${raised.join('; ')}` : ''}.`,
    ...(LAW_NOTES.reserves[/** @type {'California' | 'Florida'} */ (state)] ? ['', LAW_NOTES.reserves[/** @type {'California' | 'Florida'} */ (state)]] : []),
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
