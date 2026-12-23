// 电话里答应的事，写下来请对方回一句“确认”（读帖 2026-12-23，r/fuckHOA 1cwvxm7：协会承认剪了网线，三方通话里答应付网络公司的修理费，
// 另免两个月会费，业主接受了，明天就来接线；一切都只在电话里）。网站原来写的是“停工、出示授权、否则上法院”，等于把刚谈成的事推翻。
// 站两边想：协会认了错、道了歉，信要让它好办：只列说好的几件，回一个词就行。
// 但接电话的人未必能替协会做主，账上不改、滞纳金照滚，所以要有权的人确认、要在账上看得见。
// 谁犯的错谁出钱：派来的人弄错了，该由承包商或物业赔给协会，不该让别的业主替他摊。
// 不引法条。后果只说一件真的：没办到之前，原来的损失还没有了结；都办到了，这件事就结束。
// 算完：账上看得到免掉的两个月、没有滞纳金；修理费由协会付清；以后动线先找他。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const CONFIRM_DAYS = 7;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const cap = (x) => x.replace(/^[a-z]/, (c) => c.toUpperCase());

/** 一行一件；AI 常把几件写成一行，用分号隔开也行。 */
export const agreedList = (x) => String(x || '').split(/\n+|;\s+/).map((y) => t(y.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ''))).filter(Boolean);
const waives = (items) => items.some((x) => /\b(?:waiv\w*|credit\w*|refund\w*|forgiv\w*|remov\w*|reduc\w*|free)\b[^.]*\b(?:dues|fees?|fines?|assessments?|charges?|account|months?)\b|\b(?:dues|fees?|fines?|assessments?|months?)\b[^.]*\b(?:waiv\w*|credit\w*|refund\w*|forgiv\w*|free)\b/i.test(x));

export function confirmAgreementLetter({ agreed = '', about = '', when = '', withWhom = '', payee = '', mistake = false, prevent = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const items = agreedList(agreed);
  const due = human(addDays(today, CONFIRM_DAYS));
  const asks = [
    `Reply "confirmed" by ${due}, or tell me what you understood differently. If the person I spoke with cannot decide this for the association, please have someone who can reply.`,
    ...(waives(items) ? ['Send me an account statement that shows the credit, for which months or charges, and that no late fee or interest is added because of it. I will keep paying as usual until the statement shows it.'] : []),
    ...(t(payee) ? [`Give ${t(payee)} the name and email address its bill should go to, so that it is not billed to me.`] : []),
    ...(mistake ? ['If a contractor or the management company made the mistake, please ask it to cover this cost, so that the other owners do not pay for it.'] : []),
    ...(t(prevent) ? [`From now on: ${t(prevent)}.`] : []),
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `Thank you for working this out with me${t(about) ? `. This is about ${t(about)}` : ''}. I am writing down what we agreed${t(withWhom) ? ` with ${t(withWhom)}` : ''}${t(when) ? ` ${t(when)}` : ''}, so that everyone has the same record.`,
    '',
    items.length ? 'We agreed that:' : 'Please write back with each thing the association agreed to do, and by when.',
    ...items.map((x) => `- ${cap(x)}.`),
    '',
    'Please:',
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    'When all of this is done, the matter is settled for me. Until then I am not giving up any claim for what happened.',
    '',
    'Please keep this email with my account and the association\'s records.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 给上门修的那家公司：账单寄给谁、怎么装、留张照片。小区外的公司，不提我们。 */
export function confirmToCompany({ payee = '', work = '', when = '', hoaName = '', name = '', home = '' }) {
  return [
    `To ${t(payee) || 'the company'}`,
    '',
    `This is about the repair at my home${t(home) ? `, ${t(home)}` : ''}. The homeowners association${hoaName ? `, ${hoaName},` : ''} agreed${t(when) ? ` ${t(when)}` : ''} to pay for it, including any extra fees.`,
    '',
    'Please:',
    '1. Note on the work order that the association is to be billed, not me, and tell me which address or contact you have for the bill.',
    `2. ${t(work) ? `Do the work this way: ${t(work)}.` : 'Put the line or equipment where it is protected and out of sight where you can.'}`,
    '3. Send me the work order or ticket number, and a photo or short note of where everything runs when it is finished.',
    '4. Put on my account any credit you promised for the days without service.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

const GIVES = /\b(?:they|hoa|association|board|manager|management|president)\b[^.!?\n]{0,60}\b(?:agreed|promised|offered|said they(?:'ll| will| would)|greenlit|will|'ll)\b[^.!?\n]{0,80}\b(?:pay|cover|waiv\w*|credit|refund|reimburs\w*|fix|replace|give me)\b/i;
const TAKEN = /\b(?:I|we) (?:have )?(?:agreed|accepted|said yes|took (?:it|the offer))\b/i;
const BROKEN = /\b(?:now|then|since|but)\b[^.!?\n]{0,60}\b(?:refus\w*|den(?:y|ies|ied)|won't|back(?:ed|ing) out|chang\w* (?:their|its) mind|went back|never (?:paid|did|came|happened|showed))\b|\b(?:still (?:haven't|hasn't|have not|has not)|ignor\w*|stopped (?:answering|replying))\b/i;

/** 对方已经答应了赔法，他也接受了，还没反悔：这时不写叫停、追责的信。 */
export function settledSaid(said) {
  const s = String(said || '').replace(/\u2019/g, "'");
  return GIVES.test(s) && TAKEN.test(s) && !BROKEN.test(s);
}
