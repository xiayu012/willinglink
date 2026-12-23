/* 罚款滚成了留置权，律师说要拍卖房子（2026-12-23，r/fuckHOA 1xt8kcc：人行道缝里一根草被罚，听证那天在生孩子，
 * 产后没顾上，罚款加利息滚到 4000 美元，登记了留置权还说要止赎。向律师要来通知、罚款表和日期，一对就对出好几处错，罚款和利息撤了，只付剩下的）。
 * 原来两封信都不够：罚款异议信只向董事会要再听证，不提留置；账单那封只要明细，不问罚款是怎么来的、罚款能不能拿来拍卖房子。
 * 罚款异议那条路（fine-lien.mjs，同日读帖 1piiowe）管的是只有罚款的留置；这里管账单那条路，以及对方把文件寄来以后。
 * 两边都要照顾：真欠的会费照付，协会拿不出依据的罚款才请它撤；付清后请它登记解除，双方都了结。没有专门规定的州一句法条不写，只请对方说出凭哪一条。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { fineLienLines } from './fine-lien.mjs';

export const FOUND_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');

/** 光凭罚款能不能留置、拍卖：该州读到的那一句，没有就是空（条文和 56 个辖区的结论在 fine-lien.mjs、law-sweeps/fine-only-lien.mjs）。 */
const limit = (/** @type {string} */ state, condo = false) => fineLienLines(state, condo).filter(Boolean).join(' ');

/** 欠的钱里有协会的罚款（“fine with me”“I'm fine”不算；“没有罚款”不算）。 */
export const fineDebt = (/** @type {string} */ said) =>
  /(?:\b(?:fined|fines|(?:a|the|this|that|each|every|my|one|violation|unpaid|original) fine)|\d fine)\b(?! with| by me| print)/i.test(String(said ?? '').replace(/\bno (?:fines?|fined)\b/gi, ''));
/** 已经走到留置、止赎或律师。 */
export const lienTalk = (/** @type {string} */ said) => /\b(liens?|foreclos\w*)\b/i.test(String(said ?? '').replace(/\bno liens?\b/gi, ''));
/** 听证没去成是他自己有事，不是通知来晚了。 */
export const ownReason = (/** @type {string} */ said) => {
  const s = String(said ?? '');
  return /\b(giving birth|gave birth|in labor|newborn|hospital\w*|surgery|sick|ill|illness|depress\w*|funeral|passed away|death in|out of town|travel\w*|deployed|at work|working|forgot|couldn'?t (?:go|attend|make it)|could not (?:go|attend|make it))\b/i.test(s)
    && !/\b(notice|letter|mail)\b[^.]{0,60}\b(late|after|never|not (?:get|receive|arrive))\b|\b(never|didn'?t|did not) (?:get|got|receive\w*)\b[^.]{0,40}\b(notice|letter|mail)\b/i.test(s);
};

const PAPERS = 'each violation notice with its date, the photo and the wording of the rule; each hearing notice, with how and when it was sent; the written decision; and the schedule of fines in force on that date';

/** 给董事会那封里多出来的几条。 @param {{ state?: string, condo?: boolean, details?: string }} p */
export function fineDebtAsks({ state = '', condo = false, details = '' }) {
  const law = limit(state, condo);
  return [
    `For the fines in this balance, send me ${PAPERS}. Remove any fine these papers do not support, with the interest and legal costs that came from it.`,
    `Split the balance, and any lien, into dues, fines, interest and legal costs, and name the provision or law that lets each part be secured by a lien.${law ? ` ${law} Please confirm in writing that the association will follow this, and take no foreclosure step while this is open.` : ' Please do not start a foreclosure over the fines while this is open.'}`,
    ...(/\b(missed|couldn'?t|could not|did not|didn'?t|unable)\b[^.]{0,40}\bhearing\b/i.test(details) ? ['I was not at the hearing. Please reopen that decision and let me respond in writing or at the next board meeting.'] : []),
    'Once I have paid what is properly owed, record a release of any lien and send me the recorded copy.',
  ];
}

/** 给律所或催收方那封里多出来的两条。 @param {{ state?: string, condo?: boolean }} p */
export function fineDebtCollector({ state = '', condo = false }) {
  const law = limit(state, condo);
  return [`5. The papers behind each fine: ${PAPERS}.`, '6. A copy of any recorded lien, showing how much of it is dues, fines, interest and legal costs.', ...(law ? ['', law] : [])];
}

/** 文件寄来了，他对出了不符的地方：第二封，一条条摆出来，请对方改账、给出最后的数、付清就解除。
 * @param {{ found?: string, state?: string, condo?: boolean, fines?: boolean, hoaName?: string, home?: string, name?: string, today?: string }} p */
export function foundLetter({ found = '', state = '', condo = false, fines = false, hoaName = '', home = '', name = '', today = fineToday() }) {
  const items = String(found).split(/\n|;/).map((x) => t(x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ''))).filter(Boolean);
  const law = fines ? limit(state, condo) : '';
  return [
    `To the Board of Directors and to the lawyer or collector for ${t(hoaName) || 'the association'}`,
    '',
    `Thank you for sending the papers on my account${t(home) ? ` for ${t(home)}` : ''}. I compared them with each other and with the amounts you are asking for. These do not match:`,
    '',
    ...items.map((x) => `- ${x[0].toUpperCase()}${x.slice(1)}.`),
    '',
    `Please, by ${human(addDays(today, FOUND_DAYS))}:`,
    '1. Correct each item, or show me the page that supports it.',
    `2. Remove ${fines ? 'any fine or other charge' : 'any charge'} you cannot support, with the interest, late fees and legal costs that came from it.`,
    '3. Send me a corrected statement with one final amount, and how to pay it. I will pay what is properly owed.',
    '4. Confirm that this payment closes the account, and that a release of any lien will be recorded and a copy sent to me.',
    '',
    `Until then, please take no further collection step${fines ? ' or foreclosure step' : ''}, and add no fees.`,
    ...(law ? ['', law] : []),
    '',
    'Please reply in writing.',
    ...(t(name) ? ['', t(name)] : []),
  ].join('\n');
}
