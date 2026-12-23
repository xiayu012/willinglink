/* 钱已经付给催收公司，还差一张“清了”的纸（2026-12-23，r/fuckHOA n4d9x4：刚来美国的人盖了房，主协会和子协会各来一封账单，
 * 一笔没付成就转了催收，他连本带费用付给了催收公司，没人告诉他什么时候算完）。
 * 原来的信当他还没付：请协会“找我的付款”“出一张付多少能结案的单子”“叫催收方先停手”。这时该要的是：
 *   两边各写一句余额为零；转催收之前的通知寄到哪里、哪天寄的；以后先发邮件再转催收。
 * 通知真寄过、他没看见，费用就该他出；没按规定寄过，才请协会退。所以只请它拿出来，不说它乱收。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;

/** 本人说已经付给催收公司；还在被追更多钱的不算。 */
export function paidCollector(/** @type {unknown} */ said) {
  const s = String(said ?? '');
  if (/\b(still|now|also)\b[^.;]{0,40}\b(say|says|want|wants|claim|claims|demand|demands|asking|adding)\b[^.;]{0,40}\b(owe|more|another|balance|\$)/i.test(s)) return false;
  return s.split(/(?<=[.!?])\s+|\n+/).some((x) => /\bcollect(ion|ions|or|ors)\b/i.test(x) && /\b(I|we)\b[^.;]{0,60}\bpa(i|ye)d\b/i.test(x)
    && /\bpa(i|ye)d (off )?(the|a|that|this|their) (debt )?(collect(ion|ions|or|ors)|agency)\b|\bpa(i|ye)d\b(?:(?!\b(?:but|and|so|sent|went|they)\b)[^.;]){0,50}\bto (the|a|that) (debt )?collect|\bcollect(ion|or)s?( agency| company)?,? (and|then) (I |we )?pa(i|ye)d\b/i.test(x)
    && !/\b(not|never|n['’]t|before|until|if|unless)\b[^.;]{0,30}\bpa(y|id|yed)\b/i.test(x));
}

/** @param {{ details?: string, hoaName?: string, home?: string, name?: string, law?: string, today?: string }} p */
export function clearedLetter({ details = '', hoaName = '', home = '', name = '', law = '', today = fineToday() }) {
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager', '',
    `I am writing about my account${home ? ` for ${home}` : ''}. I have paid the collection agency, and I would like this closed properly on both sides.`,
    ...(details ? ['', details] : []),
    '', `Please send me, by ${human(addDays(today, DAYS))}:`,
    '1. Written confirmation that my balance is zero, the date the association received the money from the collection agency, and that nothing more is owed on this. If a lien was recorded, send me the release.',
    '2. An itemized statement from the first unpaid amount to today: every charge, every fee, every payment, and how each payment was applied.',
    '3. Each bill and notice sent before the account went to collection, with its date, the address it went to and how it was sent.',
    `4. If a notice that was required before collection was not sent, a refund of the collection fees I paid.${law ? ` ${law}` : ''}`,
    '5. The mailing address and email you have for me, so that I can correct them. Please use this email address for every bill and reminder from now on, as well as mail.',
    '', 'I want to pay on time. If a payment of mine ever fails or is late again, please email or call me before it goes to a collection agency.',
    '', 'Please reply to this email.',
    ...(name ? ['', name] : []),
  ].join('\n');
}

/** 给催收公司：付清的凭证，和有没有上过信用记录。 @param {{ hoaName?: string, home?: string, name?: string }} p */
export function collectorPaidLetter({ hoaName = '', home = '', name = '' }) {
  return [
    hoaName ? `To the collection agency collecting for ${hoaName}` : 'To the collection agency collecting for my homeowners association', '',
    home ? `Re: the account for ${home}` : 'Re: my homeowners association account', '',
    'I have paid this account to you. My receipt is attached. Please send me:',
    '1. A letter saying that the account is paid in full and closed, with the amount and the date you received it.',
    '2. How my payment was divided: the assessment, and each fee you charged.',
    '3. The date you sent the association its share.',
    '4. Whether you reported this account to any credit bureau. If you did, please report it as paid and tell me the date.',
    '', 'Please reply in writing to this email address.',
    ...(name ? ['', name] : []),
  ].join('\n');
}
