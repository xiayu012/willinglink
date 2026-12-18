// “请董事会给一个例外”（2026-12-18，车轮：没被任何功能办成的帖子里约一成——规则本身清楚，但业主的情况特殊：
// 想要豁免/例外（variance）、多一点时间、分期付款、或者请董事会认回以前口头或非正式给过的同意）。
// 业主写给董事会：说清要什么例外、为什么、自己愿意做什么来减轻影响、到什么时候为止；请董事会表决并书面答复，答复前先不罚。
// 只在德州的分期付款请求里引 §209.0062，其余不引法条；不说董事会“必须”同意；信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { PAYMENT_PLAN_TX } from './law-notes.mjs';

export const EXCEPTION_DAYS = 14;
export const EXCEPTION_KINDS = {
  variance: 'An exception to a rule for my situation (a variance)',
  time: 'More time to fix something or comply',
  plan: 'A payment plan for an amount I owe',
  earlier: 'To honor an approval I was given earlier',
};
const ASK = {
  variance: 'I am asking the board for an exception to a rule for my situation (a variance).',
  time: 'I am asking the board for more time to comply.',
  plan: 'I am asking the board for a payment plan.',
  earlier: 'I am asking the board to confirm, in writing, an approval I was given earlier.',
};
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function exceptionRequestLetter({ kind = '', what = '', why = '', offer = '', until = '', hold = false, state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, EXCEPTION_DAYS);
  const [w, y, o] = [sentence(what), sentence(why), sentence(offer)];
  const u = String(until ?? '').trim().replace(/[.\s]+$/, '');
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    ASK[/** @type {keyof typeof ASK} */ (kind)] ?? 'I am asking the board for an exception for my situation.',
    ...(w ? ['', `What I am asking for: ${w}`] : []),
    ...(y ? [`Why: ${y}`] : []),
    ...(o ? [`What I will do in return: ${o}`] : []),
    ...(u ? [`I am asking for this until ${u}.`] : []),
    // 德州分期付款：§209.0062（2026-12-18 读过原文）。别的州、别的请求不引法条。
    ...(kind === 'plan' && state === 'Texas' ? ['', PAYMENT_PLAN_TX] : []),
    '',
    `Please put this request before the board and send me its decision in writing by ${due}. If the board says no, please tell me the reason and whether a different arrangement would be acceptable.`,
    ...(hold ? ['', 'While the board considers this, please hold any fine, late fee or further action on this matter.'] : []),
    '',
    'I am not disputing the rule. I am asking the board to use its judgment for this one case. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
