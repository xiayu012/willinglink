// “请董事会给一个例外”（2026-12-18，车轮：没被任何功能办成的帖子里约一成——规则本身清楚，但业主的情况特殊：
// 想要豁免/例外（variance）、多一点时间、分期付款、或者请董事会认回以前口头或非正式给过的同意）。
// 业主写给董事会：说清要什么例外、为什么、自己愿意做什么来减轻影响、到什么时候为止；请董事会表决并书面答复，答复前先不罚。
// 只在德州的分期付款请求里引 §209.0062，其余不引法条；不说董事会“必须”同意；信不留 [方括号]，没填的整句省掉。
// 读帖 2026-12-23（16phlln）：章程自己写了困难例外：书面申请、写明事实、董事会“三十天内必须”准或不准。业主早寄过信，经理口头说多半不行。
// 这就不只是求情：引章程原话，请它照自己的期限答复，经理的猜测不算董事会的决定；第一封少了什么，这一封补全。
// 不写“逾期就算批准”：章程没这么说。也不写“可以先租”。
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

export function exceptionRequestLetter({ kind = '', what = '', why = '', offer = '', until = '', clause = '', decideIn = '', applied = '', managerSaid = false, hold = false, state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, EXCEPTION_DAYS);
  const [w, y, o] = [sentence(what), sentence(why), sentence(offer)];
  const u = String(until ?? '').trim().replace(/[.\s]+$/, '');
  const c = String(clause ?? '').trim().replace(/^["“”\s]+|["“”\s]+$/g, '');
  const span = String(decideIn ?? '').trim().replace(/^within\s+/i, '').replace(/[.\s]+$/, '');
  const before = String(applied ?? '').trim().replace(/^on\s+/i, '').replace(/[.\s]+$/, '');
  // “until At least six months”不通：说的是多长时间，不是到哪一天。
  const long = /^(for\s+)?(at least|about|up to|a|an|one|two|three|six|twelve|\d+)\b.*\b(day|week|month|year)s?\b/i.test(u);
  const say = u.replace(/^(for|until)\s+/i, '').replace(/^(At|About|Up|A|An|One|Two|Three|Six|Twelve)\b/, (x) => x.toLowerCase());
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    ASK[/** @type {keyof typeof ASK} */ (kind)] ?? 'I am asking the board for an exception for my situation.',
    ...(w ? ['', `What I am asking for: ${w}`] : []),
    ...(y ? [`Why: ${y}`] : []),
    ...(o ? [`What I will do in return: ${o}`] : []),
    ...(u ? [`I am asking for this ${long ? 'for' : 'until'} ${say}.`] : []),
    ...(c ? ['', `Our documents provide for this: “${c}”`] : []),
    ...(before ? [`${c ? '' : '\n'}I first applied ${/^(in|last|about|around|before|earlier|this)\b|\bago$/i.test(before) ? before : `on ${before}`}. If anything the documents ask for was missing then, please tell me what it is and treat this letter as completing that application.`] : []),
    // 德州分期付款：§209.0062（2026-12-18 读过原文）。别的州、别的请求不引法条。
    ...(kind === 'plan' && state === 'Texas' ? ['', PAYMENT_PLAN_TX] : []),
    '',
    span
      ? `Our documents give the board ${span} to decide.${before ? ' That time runs from my first application, so please' : ' Please'} put this before the board and send me its decision in writing within that time, or by ${addDays(today, 7)} if it has already passed. If the board says no, please give me the reason, the facts it relied on, and how earlier requests under the same provision were decided (names can be left out).`
      : `Please put this request before the board and send me its decision in writing by ${due}. If the board says no, please tell me the reason and whether a different arrangement would be acceptable.`,
    ...(managerSaid ? ['', 'The manager has told me what the answer is likely to be. I am asking for the decision of the board itself.'] : []),
    ...(hold ? ['', 'While the board considers this, please hold any fine, late fee or further action on this matter.'] : []),
    '',
    c ? 'I am not disputing the rule. I am asking the board to apply the exception that is written into it. Please reply to this email.' : 'I am not disputing the rule. I am asking the board to use its judgment for this one case. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
