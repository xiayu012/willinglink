// 会费涨得离谱、突然来一笔特别摊派（2026-12-16，覆盖地图“部分覆盖”里最大的一块：会费上涨约 425，特别摊派约 260 个帖子）。
// 业主写给董事会和物业：要预算报告、通知记录和通过的会议记录、章程里的授权，并问清算法。
// 只写 2026-12-16 读过原文的加州（leginfo.legislature.ca.gov）：
//   Civil Code §5605(b)：除非得到法定人数中多数成员的批准，董事会不得收比上一财年高出 20% 以上的常规摊派，
//   也不得收合计超过年度预算总支出 5% 的特别摊派；§5605(a)：年度涨价要先按 §5300(b) 发了预算报告，否则也要成员批准；
//   §5610：紧急情况例外（法院命令、危及健康安全的费用、无法预见的费用——最后一种要先通过带书面理由的决议并随通知发给成员）。
// 华盛顿、科罗拉多、罗得岛、犹他的业主可以直接否决预算：见首页“Reject your HOA's budget”，不在这里重复。
// 别的州一律不写条文号（没读过）。信不留 [方括号]，没填的整句省掉。
import { amountText } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { LAW_NOTES } from './law-notes.mjs';

export const INCREASE_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
// 只认纯数字（可带 $ 和逗号，后面可以跟“a month”“per quarter”这类周期）；"about 6k"、"6k" 这类不猜，当作没填。
// 2026-12-21：业主常说“$285 a month”，原来连数字一起丢掉，信里就只剩“常规会费涨了”。
const num = (x) => {
  const s = String(x ?? '').trim().replace(/[.\s]+$/, '').replace(/\s*(?:\/|(?:a|per|each|every)\s)\s*(?:month|quarter|year)$|\s+(?:monthly|quarterly|yearly|annually)$/i, '').replace(/[$,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? Number(s) : 0;
};
const money = (n) => `$${Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2)}`;

/** 常规摊派涨幅（%，保留一位小数）；任何一个数没填或为 0 返回 null。 */
export function increasePercent(oldAmount, newAmount) {
  const a = num(oldAmount), b = num(newAmount);
  if (!a || !b) return null;
  return Math.round(((b - a) / a) * 1000) / 10;
}

export function assessmentIncreaseLetter({ kind = 'regular', oldAmount = '', newAmount = '', period = '', special = '', share = '', needsVote = false, state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, INCREASE_DAYS);
  const ca = state === 'California';
  const note = /** @type {Record<string, string>} */ (LAW_NOTES.assessment_increase)[state];
  const pct = kind === 'regular' ? increasePercent(oldAmount, newAmount) : null;
  const per = period ? ` per ${t(period)}` : '';
  const what = kind === 'special'
    ? `the special assessment${num(special) ? ` of ${money(num(special))}` : amountText(special) ? ` of ${amountText(special)}` : ''}`
    : pct !== null
      ? `the increase in the regular assessment from ${money(num(oldAmount))} to ${money(num(newAmount))}${per}, which is ${pct}%`
      : 'the increase in the regular assessment';
  // 读帖 2026-12-19：每户份额算错（18bji6j 章程按面积、实际按卧室数收，律师都说了也不改；17fjwvv 小户该少付 18%，多付了十年；14pkeyy 加盖后没重算；1743rjy 小楼和大楼一样多）。
  // 差额怎么退各家章程和各州说法不同，没读到依据，所以只请董事会说明怎么处理，不写“必须退”。别户的数字也要改，所以请它放到会上议，别只改一家。
  if (kind === 'share') return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    'I am writing about how my share of the dues and assessments is calculated. I believe it does not follow our governing documents.',
    ...(t(share) ? [`${t(share)}.`] : []),
    '',
    'Please send me, by ' + due + ':',
    '1. The section and the table in the governing documents that set the share of each home, with any recorded amendments.',
    '2. The calculation used for my home now, and since when.',
    '3. If the two differ, the date from which every home will be charged the share in the documents, and how the board will treat the difference already paid.',
    '4. If the board believes the current method is right, the provision it relies on.',
    '',
    'This affects every owner, so please put it on the agenda of the next board meeting and tell me the date.',
    'I will keep paying while you look into it. This letter is not a refusal to pay.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
  return [
    needsVote
      ? (hoaName ? `To the Board of Directors, the manager and the owners of ${hoaName}` : 'To the Board of Directors, the manager and the owners')
      : (hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager'),
    '',
    `I am writing about ${what}.`,
    // 只引读过原文的条文：加州 Civil Code §5605、§5615 等；佛州 Fla. Stat. §720.303(2)(c)2（2026-12-18 读自 leg.state.fl.us，HOA；公寓适用 chapter 718，没读，不引）。
    ...(note ? ['', note] : []),
    '',
    'Please send me, by ' + due + ':',
    '1. The budget report or budget behind it, and an explanation of each line that went up.',
    '2. The notice that told owners, with its date, and the minutes of the meeting that adopted it.',
    '3. The provision of the governing documents that authorizes it, and how the amount was calculated.',
    ...(ca ? [
      '4. Whether the members approved it. If the board relies on an emergency under §5610, the resolution with its written findings.',
    ] : []),
    // 2026-12-18 整堆读特别摊派 45 帖：很多业主说章程要业主投票、董事会没投就收。一户问是抱怨，多户问就是投票的事。
    // 2026-12-19 属性交叉发现：摊派和“自家保险”常在同一批帖里。不少住户险带摊派损失保障，但要协会给出理赔号和自付额文件。
    ...(kind === 'special' ? ['', 'If any part of this covers an insurance deductible, a loss that the master policy did not pay in full, or a claim against the association, please say so and send me the claim number, the adjuster and the deductible, so that I can file with my own insurer under any loss assessment coverage.'] : []),
    ...(needsVote ? ['', 'Our governing documents require a vote of the owners for this. Please send me the date of that vote, the ballots cast and the result. If no vote was held, please do not collect this assessment until one is.', '', 'To my neighbors: if you also did not get to vote on this, please press Reply all and say so.'] : []),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
