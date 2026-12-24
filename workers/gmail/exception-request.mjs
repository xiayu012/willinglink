// “请董事会给一个例外”（2026-12-18，车轮：没被任何功能办成的帖子里约一成——规则本身清楚，但业主的情况特殊：
// 想要豁免/例外（variance）、多一点时间、分期付款、或者请董事会认回以前口头或非正式给过的同意）。
// 业主写给董事会：说清要什么例外、为什么、自己愿意做什么来减轻影响、到什么时候为止；请董事会表决并书面答复，答复前先不罚。
// 只在德州的分期付款请求里引 §209.0062，其余不引法条；不说董事会“必须”同意；信不留 [方括号]，没填的整句省掉。
// 读帖 2026-12-23（16phlln）：章程自己写了困难例外：书面申请、写明事实、董事会“三十天内必须”准或不准。业主早寄过信，经理口头说多半不行。
// 这就不只是求情：引章程原话，请它照自己的期限答复，经理的猜测不算董事会的决定；第一封少了什么，这一封补全。
// 不写“逾期就算批准”：章程没这么说。也不写“可以先租”。
// 读帖 2026-12-23（fjsgzi，爱荷华公寓）：章程写着客人住过两周要报董事会批，业主申请和申诉都被拒，想让回不了家的留学生住父母空着的房子。
//   以前会写成“I first applied on We already asked…”，还说“把这封当作补全申请”，好像董事会没答过。
//   拒过的就照实写：请它看新的条件再定一次；还是不行，就说清依据哪一句、担心什么、什么条件能答应。规矩站得住就认，不说董事会越权。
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
/** 这件事是不是在钱上缓一缓：分期，或者“多给点时间”里要付的是钱（只看请求本身，不看理由里提到的钱）。 */
export function exceptionAboutMoney({ kind = '', what = '' }) {
  return kind === 'plan' || (kind === 'time' && /\$\s?\d|\b(pay|paying|payments?|assessments?|dues|late fees?|balance|owed?|owing)\b/i.test(String(what ?? '')));
}
// 付不出钱的那一种（2026-12-24，r/HOA 1mjph77：佛州 8.5 万特别摊派，口头要一周宽限被拒）：请一次性免滞纳金、问晚付到底会怎样、要现成的分期和滞纳金政策。
// 会有什么后果一律问、不断言；不写“董事会必须给”。董事会对各户要一视同仁，所以不说“请对我特殊对待”。除德州分期外不引法条（各州分期与滞纳金的规定这封信没有逐州读过）。
const WAIVE = 'If a late fee has been charged on this, or would be charged while we work this out, I ask the board to waive it this one time.';
const IF_LATE = 'Please also tell me in writing what happens if this is paid late: the date it counts as late, any late fee and interest, whether and when the account would go to a collection agent or attorney, whether a lien would be recorded, and where our documents or policies say so.';
const EVEN = 'If the association has a written policy on payment plans or late fees, please send it to me. I am not asking for better terms than another owner in the same position would get.';
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function exceptionRequestLetter({ kind = '', what = '', why = '', offer = '', until = '', clause = '', decideIn = '', applied = '', denied = false, managerSaid = false, hold = false, state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, EXCEPTION_DAYS);
  const money = exceptionAboutMoney({ kind, what });
  const [w, y, o] = [sentence(what), sentence(why), sentence(offer)];
  const u = String(until ?? '').trim().replace(/[.\s]+$/, '');
  const c = String(clause ?? '').trim().replace(/^["“”\s]+|["“”\s]+$/g, '');
  const span = String(decideIn ?? '').trim().replace(/^within\s+/i, '').replace(/[.\s]+$/, '');
  const before = String(applied ?? '').trim().replace(/^on\s+/i, '').replace(/[.\s]+$/, '');
  // 填的是一整句话（“We already asked the board…”）时原样成句，不塞进“I first applied on …”。
  const told = /\b(i|we|they|the board|the request|our|my)\b/i.test(before);
  const no = denied || /\b(denied|turned (it |us |me )?down|refused|rejected|declined|said no)\b/i.test(before);
  // “until At least six months”不通：说的是多长时间，不是到哪一天。
  const long = /^(for\s+)?(at least|about|up to|a|an|one|two|three|six|twelve|\d+)\b.*\b(day|week|month|year)s?\b/i.test(u);
  const say = u.replace(/^(for|until)\s+/i, '').replace(/^(At|About|Up|A|An|One|Two|Three|Six|Twelve)\b/, (x) => x.toLowerCase());
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    money && kind === 'time' ? 'I am asking the board for more time to pay.' : ASK[/** @type {keyof typeof ASK} */ (kind)] ?? 'I am asking the board for an exception for my situation.',
    ...(w ? ['', `What I am asking for: ${w}`] : []),
    ...(y ? [`Why: ${y}`] : []),
    ...(o ? [`What I will do in return: ${o}`] : []),
    ...(u ? [`I am asking for this ${long ? 'for' : 'until'} ${say}.`] : []),
    ...(c ? ['', `Our documents provide for this: “${c}”`] : []),
    ...(before || no ? [...(c ? [] : ['']), `${told ? sentence(before) : before ? `I first applied ${/^(in|last|about|around|before|earlier|this)\b|\bago$/i.test(before) ? before : `on ${before}`}.` : ''}${no
      ? `${told ? '' : `${before ? ' ' : ''}The board said no.`} Please look at it again${o ? ' with what I offer here' : ''}. If the answer is still no, tell me which part of the rule it rests on, what problem the board expects, and what condition would let it say yes.`
      : ' If anything the documents ask for was missing then, please tell me what it is and treat this letter as completing that application.'}`.trimStart()] : []),
    // 德州分期付款：§209.0062（2026-12-18 读过原文）。别的州、别的请求不引法条。
    ...(kind === 'plan' && state === 'Texas' ? ['', PAYMENT_PLAN_TX] : []),
    ...(money ? ['', WAIVE, '', IF_LATE, '', EVEN] : []),
    '',
    span
      ? `Our documents give the board ${span} to decide.${before ? ' That time runs from my first application, so please' : ' Please'} put this before the board and send me its decision in writing within that time, or by ${addDays(today, 7)} if it has already passed. If the board says no, please give me the reason, the facts it relied on, and how earlier requests under the same provision were decided (names can be left out).`
      : `Please put this request before the board and send me its decision in writing by ${due}.${no ? '' : ' If the board says no, please tell me the reason and whether a different arrangement would be acceptable.'}`,
    ...(managerSaid ? ['', 'The manager has told me what the answer is likely to be. I am asking for the decision of the board itself.'] : []),
    ...(hold ? ['', 'While the board considers this, please hold any fine, late fee or further action on this matter.'] : []),
    '',
    // 缓交钱的信不写“我不争这条规矩”：那笔钱对不对他可能另有意见，求缓交不等于认账。
    c ? 'I am not disputing the rule. I am asking the board to apply the exception that is written into it. Please reply to this email.' : money ? 'Please reply to this email.' : 'I am not disputing the rule. I am asking the board to use its judgment for this one case. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 请邻居一起签：只写请求本身。为什么要这个例外是他家的事，不替他告诉邻居；他愿意自己说。 */
export function exceptionJointItems({ kind = '', what = '' }) {
  const w = String(what ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
  return kind === 'variance' && w ? [
    `Approve this exception for one home: “${w}”`,
    'Decide it at an open board meeting where owners can speak',
    'If the board cannot approve it as asked, say in writing what condition would let it say yes',
  ] : [];
}
