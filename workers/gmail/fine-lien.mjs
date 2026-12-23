/* 罚款滚成了留置权，律师说要拍卖房子（2026-12-23，r/fuckHOA 1xt8kcc：人行道缝里一根草被罚，听证那天在生孩子，
 * 产后没顾上，罚款加利息滚到 4000 美元，登记了留置权还说要止赎。向律师要来通知、罚款表和日期，一对就对出好几处错，罚款和利息撤了，只付剩下的）。
 * 原来两封信都不够：罚款异议信只向董事会要再听证，不提留置；账单那封只要明细，不问罚款是怎么来的、罚款能不能拿来拍卖房子。
 * 两边都要照顾：真欠的会费照付，协会拿不出依据的罚款才请它撤；付清后请它登记解除，双方都了结。
 * 法条：2026-12-23 在法条库里逐州读原文，56 个辖区见 law-sweeps/fine-lien.mjs。没有专门规定的州一句不写，只请对方说出凭哪一条。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const FOUND_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');

const NC = 'a lien for a debt made up only of fines, the interest on them and the attorney\'s fees tied to them "may only be enforced by judicial foreclosure," which means in court.';
const HI = 'an association may not use nonjudicial or power of sale foreclosure for a lien that "arises solely from fines, penalties, legal fees, or late fees." That foreclosure has to be filed in court.';
const UT = 'an association may not use nonjudicial foreclosure to enforce a lien if the lien includes a fine.';
/** @type {Record<string, { hoa?: string, condo?: string }>} */
const LAW = {
  Arizona: {
    hoa: 'Under A.R.S. §33-1807(B), member expenses, which §33-1802 defines to include monetary penalties, "are not enforceable as common expense liens." The association needs a court judgment for them, and that judgment lien "may not be foreclosed."',
    condo: 'Under A.R.S. §33-1256(B), unit owner expenses, which §33-1202 defines to include monetary penalties, "are not enforceable as common expense liens." The association needs a court judgment for them, and that judgment lien "may not be foreclosed."',
  },
  California: both('Under Civil Code §5725(b), a monetary penalty for not following the governing documents, except for late payments, may not be treated as an assessment that may become a lien enforceable by a nonjudicial sale of the home.'),
  Colorado: both('Under C.R.S. §38-33.3-209.5(8)(c), an association may not foreclose on an assessment lien if the debt consists only of fines, or of collection costs or attorney\'s fees tied only to fines.'),
  Delaware: both('Under 25 Del. C. §81-316, if the only sums due are fines and related sums, a foreclosure action may not be commenced unless the association has first secured a judgment for those fines and has perfected a judgment lien.'),
  Florida: {
    hoa: 'Under Florida Statutes §720.305(2), "a fine of less than $1,000 may not become a lien against a parcel."',
    condo: 'Under Florida Statutes §718.303(3), "a fine may not become a lien against a unit."',
  },
  Hawaii: { hoa: `Under HRS §421J-10.5(a), ${HI}`, condo: `Under HRS §514B-146(a), ${HI}` },
  Illinois: both('For a master association or a common interest community association, 765 ILCS 605/18.5(c)(7) lets the board levy reasonable fines, and says that nothing in it "shall give rise to a statutory lien for unpaid fines." If you rely on another source for this lien, please name it.'),
  Maryland: both('Under Md. Code, Real Prop. §14-204(d)(2), a governing body may foreclose on a lien only if the sums it secures do not include fines, or the attorney\'s fees or costs of recovering fines.'),
  Minnesota: both('Under Minn. Stat. §515B.3-116(h), an association may not commence foreclosure over fines unless they meet the conditions for exception to the limit in §515B.3-102(a)(11) and are delinquent for more than three months.'),
  Nevada: both('Under NRS 116.31162, an association may not foreclose a lien by sale based on a fine or penalty, unless the violation poses an imminent threat of a substantial adverse effect on health, safety or welfare, or the penalty is for missing a construction schedule under NRS 116.310305.'),
  'North Carolina': { hoa: `Under N.C. Gen. Stat. §47F-3-116(h), ${NC}`, condo: `Under N.C. Gen. Stat. §47C-3-116(h), ${NC}` },
  Texas: { hoa: 'Under Texas Property Code §209.009, a property owners\' association may not foreclose its assessment lien if the debt consists solely of fines, or of attorney\'s fees tied solely to fines.' },
  Utah: { hoa: `Under Utah Code §57-8a-303(3)(c), ${UT}`, condo: `Under Utah Code §57-8-46(3)(c), ${UT}` },
  Washington: both('RCW 64.90.485(22) sets how much must be owed before a foreclosure action, and counts only assessments, "not including fines, late charges, interest, attorneys\' fees, or costs" of collection.'),
};
/** @param {string} s */
function both(s) { return { hoa: s, condo: s }; }
/* 佐治亚 2026 年 S.B. 406 第 5 节改了 §44-3-232，2027-01-01 起施行，没到日子不写。 */
const GEORGIA = 'If this community is governed by the Georgia Property Owners\' Association Act, O.C.G.A. §44-3-232, as amended from January 1, 2027, requires a minimum amount before foreclosure and says that no fine or fee is included in calculating it.';

export const FINE_LIEN_STATES = Object.keys(LAW);
/** 光凭罚款能不能留置、拍卖：该州读到的那一句，没有就是空。 */
export const fineLienLaw = (/** @type {string} */ state, condo = false, today = fineToday()) =>
  state === 'Georgia' && !condo ? (today >= '2027-01-01' ? GEORGIA : '') : LAW[state]?.[condo ? 'condo' : 'hoa'] ?? '';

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

/** 给董事会那封里多出来的几条。 @param {{ state?: string, condo?: boolean, details?: string, today?: string }} p */
export function fineLienAsks({ state = '', condo = false, details = '', today = fineToday() }) {
  const law = fineLienLaw(state, condo, today);
  return [
    `For the fines in this balance, send me ${PAPERS}. Remove any fine these papers do not support, with the interest and legal costs that came from it.`,
    `Split the balance, and any lien, into dues, fines, interest and legal costs, and name the provision or law that lets each part be secured by a lien.${law ? ` ${law} Please confirm in writing that the association will follow this, and take no foreclosure step while this is open.` : ' Please do not start a foreclosure over the fines while this is open.'}`,
    ...(/\b(missed|couldn'?t|could not|did not|didn'?t|unable)\b[^.]{0,40}\bhearing\b/i.test(details) ? ['I was not at the hearing. Please reopen that decision and let me respond in writing or at the next board meeting.'] : []),
    'Once I have paid what is properly owed, record a release of any lien and send me the recorded copy.',
  ];
}

/** 给律所或催收方那封里多出来的两条。 @param {{ state?: string, condo?: boolean, today?: string }} p */
export function fineLienCollector({ state = '', condo = false, today = fineToday() }) {
  const law = fineLienLaw(state, condo, today);
  return [`5. The papers behind each fine: ${PAPERS}.`, '6. A copy of any recorded lien, showing how much of it is dues, fines, interest and legal costs.', ...(law ? ['', law] : [])];
}

/** 文件寄来了，他对出了不符的地方：第二封，一条条摆出来，请对方改账、给出最后的数、付清就解除。
 * @param {{ found?: string, state?: string, condo?: boolean, fines?: boolean, hoaName?: string, home?: string, name?: string, today?: string }} p */
export function foundLetter({ found = '', state = '', condo = false, fines = false, hoaName = '', home = '', name = '', today = fineToday() }) {
  const items = String(found).split(/\n|;/).map((x) => t(x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ''))).filter(Boolean);
  const law = fines ? fineLienLaw(state, condo, today) : '';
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
