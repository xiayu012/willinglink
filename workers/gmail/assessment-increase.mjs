// 会费涨得离谱、突然来一笔特别摊派（2026-12-16，覆盖地图“部分覆盖”里最大的一块：会费上涨约 425，特别摊派约 260 个帖子）。
// 业主写给董事会和物业：要预算报告、通知记录和通过的会议记录、章程里的授权，并问清算法。
// 只写 2026-12-16 读过原文的加州（leginfo.legislature.ca.gov）：
//   Civil Code §5605(b)：除非得到法定人数中多数成员的批准，董事会不得收比上一财年高出 20% 以上的常规摊派，
//   也不得收合计超过年度预算总支出 5% 的特别摊派；§5605(a)：年度涨价要先按 §5300(b) 发了预算报告，否则也要成员批准；
//   §5610：紧急情况例外（法院命令、危及健康安全的费用、无法预见的费用——最后一种要先通过带书面理由的决议并随通知发给成员）。
// 华盛顿、科罗拉多、罗得岛、犹他的业主可以直接否决预算：见首页“Reject your HOA's budget”，不在这里重复。
// 其余的州用 dues-rules.mjs 和 special-assessment-rules.mjs 里已经读过原文的规定（2026-12-23 读帖 duwpuv：德州董事会没开会就涨会费，
// 信里一个法条都没有，可那两张表里早有第 209.0051 条：涨会费只能在事先通知业主的公开会上表决）。两张表也没有的州不写条文号。信不留 [方括号]，没填的整句省掉。
import { amountText } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { LAW_NOTES } from './law-notes.mjs';
import { DUES } from './dues-rules.mjs';
import { emergencyRule, specialRule } from './special-assessment-rules.mjs';

export const INCREASE_DAYS = 14;
// LAW_NOTES 里那几段多半只讲年度预算和常规会费。特别摊派只有加州、伊利诺伊两段同时讲到它；其余的州改用特别摊派自己的表
// （2026-12-23，r/HOA 1lamfb3：康州联排屋为一户的地基摊派 125,000 美元，信里引的却是管年度预算的那一款，管特别摊派的是下一款）。
const NOTE_COVERS_SPECIAL = ['California', 'Illinois'];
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

/** 本州走这一步的规定，写成信里的一两段；说不清是公寓还是独栋、两种又不一样时，各写一段（home-kind.ts 认得这两个开头）。 */
function stepLaw(state, kind, pct, homeKind) {
  const special = kind === 'special';
  // 户数、预算、文件怎么写都不知道：按条文写全的那一档来，句子里自己带着条件。
  const ruleOf = (k) => {
    const rule = special
      ? specialRule(state, { kind: k, total: 1, other: 0, budget: 0, homes: Infinity, improvement: false, docs: false })
      : DUES[state]?.rule({ kind: k, up: pct ?? Infinity, homes: Infinity, docs: false });
    // 条文只说预算、没点名特别摊派的（named: false），和只说董事会可以收、没有规定哪一步的，都压不住这一笔，不写。
    if (!rule || (special && (rule.named === false || (rule.mode === 'board' && !/notice|\btell\b|\btold\b/.test(rule.says))))) return null;
    return { ...rule, text: `under ${rule.law}, ${rule.says.replace(/\byour\b/g, 'our')}.` };
  };
  const condo = homeKind === 'hoa' ? null : ruleOf('condo');
  const hoa = homeKind === 'condo' ? null : ruleOf('hoa');
  const one = homeKind || condo?.text === hoa?.text ? condo ?? hoa : null;
  const laws = one ? [one.text[0].toUpperCase() + one.text.slice(1)]
    : [hoa && `If this is a homeowners association, ${hoa.text}`, condo && `If this is a condominium, ${condo.text}`].filter(Boolean);
  if (!laws.length) return [];
  // 对方可能真的走过这一步，所以先请它拿出来。没走过：要业主表决、或只能在公开会上定的，请它先别收；只是没寄通知的，请它补上。
  const binding = [condo, hoa].some((r) => r && (r.mode !== 'board' || /only in an open meeting/.test(r.says)));
  // 有的州允许董事会遇到紧急情况不等业主表决；真走了那条路的，请它拿出那次表决，不能一口咬定它没走程序。
  const e = special && binding ? emergencyRule(state, homeKind) : null;
  return [...laws, ...(e ? [`${e.law} has a separate route for emergencies. If the board used it, please send me the record of that vote and its reasons.`] : []), `If this law applies here, please show me when that step was taken. If ${e ? 'neither route was followed' : 'it was not'}, please ${binding ? `do not collect ${special ? 'this assessment' : 'the increase'} until ${e ? 'one is' : 'it is'}` : 'tell me how the board will put that right'}.`];
}

// 没涨价，只是看不懂账（2026-12-23，r/HOA zljky4：56 户独栋，每年每户 400 美元修路储备并进了月费，预算上又单列一次，上年储备余额没写。
// 网站把“我交 $93、多数人交 $83”写成“从 $83 涨到 $93”，质问涨了 12%）。这时要的是一张逐年的表，不是质问。
export function budgetTableLetter({ facts = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, INCREASE_DAYS);
  const seen = String(facts ?? '').trim().replace(/\s+/g, ' ');
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    'I am trying to understand how the reserve is shown in our budget. I am asking for an explanation, not disputing a charge.',
    ...(seen ? [/[.!?]$/.test(seen) ? seen : `${seen}.`] : []),
    '',
    'Please send me, by ' + due + ':',
    '1. A short table for each of the last five years: the reserve balance at the start, the amount owners paid into it, interest, what was spent and on what, and the balance at the end.',
    '2. For each year, the budget line where the owners\' payment into the reserve appears, and whether it was collected inside the dues or as a separate charge, so that it is clear nothing was charged or listed twice.',
    '3. The provision of the governing documents that sets this charge, and the minutes of any meeting that changed how it is collected.',
    '4. The latest reserve study, or the board\'s own estimate: the work it covers, the year it is expected, the cost, and the yearly amount it recommends.',
    '',
    'Other owners may have the same question. If the board agrees, please include the table with each yearly budget.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 他拿来比的那个数是别户现在交的，不是自己以前交的（“I pay $93 a month, most pay $83”）。 */
export function othersPay(said, amount) {
  const n = num(amount);
  if (!n) return false;
  return String(said ?? '').split(/(?<=[.!?])\s+|\n+/).some((x) =>
    [...x.matchAll(/\b(?:most|many|some|other|others|the rest|everyone else|neighbou?rs?|(?:other|most|some) (?:homes?|homeowners?|owners?|units?|people))\b[^.$\n]{0,40}\bpay(?:s|ing)? (?:only |about )?\$\s?([\d,]+(?:\.\d+)?)/gi)].some((m) => num(m[1]) === n));
}

export function assessmentIncreaseLetter({ kind = 'regular', oldAmount = '', newAmount = '', period = '', special = '', share = '', needsVote = false, state = '', homeKind = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, INCREASE_DAYS);
  const ca = state === 'California';
  const note = kind === 'special' && !NOTE_COVERS_SPECIAL.includes(state) ? '' : /** @type {Record<string, string>} */ (LAW_NOTES.assessment_increase)[state];
  const pct = kind === 'regular' ? increasePercent(oldAmount, newAmount) : null;
  const per = period ? ` per ${t(period).replace(/^(?:an?|per|each|every)\s+/i, '')}` : '';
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
    ...(note ? ['', note] : stepLaw(state, kind, pct, homeKind).flatMap((x) => ['', x])),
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
