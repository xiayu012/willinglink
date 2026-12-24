// 罚款已经变成留置权、律师来信威胁止赎（读帖 2026-12-23，1piiowe 和 1pij8ka 是同一家：北卡联排，外墙一侧发霉，
// 每天 100 美元罚到 12,297，通知只挂在业主网站上，他看到时已经是律师的信，信里说可能拍卖房子）。
// 他以为“人家完全有权这么做”。其实要先看三件事：有没有开过听证、通知寄到了哪里、只为罚款的留置权能走到哪一步。证据都在协会手里，所以信里逐项要。
// 也站协会那边想：霉确实在，规矩也该守。所以不说罚款全无效，只请董事会拿出那次听证的决定；拿不出就撤，拿得出就按已经改好了来谈。
// 律师是替董事会办事的，能喊停的是董事会：第一封给董事会，第二封让律师知道有争议。不请律师“放弃”，只请他先等董事会答复。
// 各州对“只为罚款的留置权”的限制（56 个辖区查过，见 law-sweeps/fine-only-lien.mjs），只写读到原句的。
//  - 北卡不是不能止赎，是只能走法院（以前页面上写成“不能止赎”，错了，已改）。
//  - 佐治亚的新句子 2027-01-01 才生效（2026 年 SB 406 第 9 条），写明日期。
//  - 路易斯安那只说 250 美元以上的罚款才有优先权，单笔还是合计没写清；明尼苏达只对少数几种罚款放行，要对照违规种类：这两州不写进信。
import { NOTICE } from './situations.mjs';
import { duesRule } from './dues-notice-rules.mjs';

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

/** law：信里那一句；worst：页面上“不交会怎样”，没写就用原来的。
 * @type {Record<string, { hoa?: string, condo?: string, worst?: string }>} */
const LIMITS = {
  Arizona: {
    hoa: 'Under A.R.S. §33-1807(B), monetary penalties are not enforceable as a common expense lien. The association has a lien for them only after it wins a judgment in a civil suit and records it, and that judgment lien may not be foreclosed.',
    condo: 'Under A.R.S. §33-1256(B), monetary penalties are not enforceable as a common expense lien. The association has a lien for them only after it wins a judgment in a civil suit and records it, and that judgment lien may not be foreclosed.',
    worst: 'In Arizona, the association gets a lien for a fine only after it wins a lawsuit and records the judgment, and that lien may not be foreclosed.',
  },
  California: { hoa: 'Under Civil Code §5725(b), a monetary penalty for breaking a rule may not be treated as an assessment that may become a lien enforceable by a trustee\'s sale.', condo: '=' },
  Colorado: { hoa: 'Under C.R.S. §38-33.3-209.5(8)(c), the association may not foreclose on a lien if the debt consists only of fines, or of collection costs or attorney fees that are only associated with fines.', condo: '=' },
  Delaware: {
    hoa: 'Under 25 Del. C. §81-316, if the only sums due are fines and related sums, a foreclosure action may not be commenced unless the association has first secured a judgment for those fines and perfected a judgment lien.', condo: '=',
    worst: 'In Delaware, the association cannot start a foreclosure over fines alone unless it first wins a judgment for them.',
  },
  Florida: { hoa: 'Under Fla. Stat. §720.305(2), a fine of less than $1,000 may not become a lien against a parcel.', condo: 'Under Fla. Stat. §718.303(3), a fine may not become a lien against a unit.' },
  Georgia: { hoa: 'If this community is under the Georgia Property Owners\' Association Act: from January 1, 2027, O.C.G.A. §44-3-232 as amended by Senate Bill 406 (2026) does not allow any fine or fee to be counted toward the minimum amount a lien must reach before foreclosure.' },
  Hawaii: {
    hoa: 'Under HRS §421J-10.5(a), a lien that arises solely from fines, penalties, legal fees or late fees may not be foreclosed by the nonjudicial or power of sale process. It must be filed in court.',
    condo: 'Under HRS §514B-146(a), a lien that arises solely from fines, penalties, legal fees or late fees may not be foreclosed by the nonjudicial or power of sale process. It must be filed in court.',
    worst: 'In Hawaii, a lien made up only of fines and related fees can be foreclosed only through a court case.',
  },
  Maryland: {
    hoa: 'Under Md. Code, Real Prop. §14-204(d)(2), the association may foreclose on a lien only if the amounts it secures do not include fines, or attorney\'s fees or costs related to recovering fines.', condo: '=',
    worst: 'In Maryland, the association may not foreclose on a lien that includes fines. It can still use other means to collect.',
  },
  Nevada: { hoa: 'Under NRS 116.31162(6), the association may not foreclose a lien by sale based on a fine unless the violation poses an imminent threat of a substantial adverse effect on health, safety or welfare, or the penalty is for missing a construction or landscaping schedule set under NRS 116.310305.', condo: '=' },
  'North Carolina': {
    hoa: 'Under N.C.G.S. §47F-3-116(h), a lien for a debt made up only of fines, interest on fines and attorneys\' fees for those fines may be enforced only by judicial foreclosure, which means a court case and not a trustee\'s sale.',
    condo: 'Under N.C.G.S. §47C-3-116(h), a lien for a debt made up only of fines, interest on fines and attorneys\' fees for those fines may be enforced only by judicial foreclosure, which means a court case and not a trustee\'s sale.',
    worst: 'In North Carolina, unpaid fines can become a lien. A lien made up only of fines can be foreclosed only through a court case, not by a trustee\'s sale without one.',
  },
  Texas: { hoa: 'Under Texas Property Code §209.009, the association may not foreclose its lien if the debt consists solely of fines or attorney\'s fees associated only with fines.', condo: 'Under Texas Property Code §82.113(e), the association may not foreclose a lien for assessments consisting solely of fines.' },
  Utah: { hoa: 'Under Utah Code §57-8a-303(3)(c), the association may not use a nonjudicial foreclosure to enforce a lien that includes a fine.', condo: 'Under Utah Code §57-8-46(3)(c), the association may not use a nonjudicial foreclosure to enforce a lien that includes a fine.' },
  Washington: {
    hoa: 'The association may not start a foreclosure unless the owner owes at least the greater of three months of assessments or $2,000 of assessments, and fines, late charges, interest and attorneys\' fees do not count toward that amount (RCW 64.38.100(2) or RCW 64.90.485(22), whichever governs this community).', condo: '=',
    worst: 'In Washington, fines do not count toward the amount of unpaid assessments that must be owed before the association may start a foreclosure.',
  },
};
export const FINE_LIEN_STATES = Object.keys(LIMITS);
const pick = (/** @type {string} */ state, condo = false) => { const r = Object.hasOwn(LIMITS, state) ? LIMITS[state] : null; return (condo ? (r?.condo === '=' ? r.hoa : r?.condo) : r?.hoa) || ''; };

/** 页面上“不交会怎样”。 */
export const fineLienWorst = (/** @type {string} */ state, condo = false) => (pick(state, condo) && LIMITS[state].worst) || '';

/** 董事会信里的法条段。 */
export const fineLienLines = (/** @type {string} */ state, condo = false) => {
  const law = pick(state, condo);
  return law ? ['', law] : [];
};

/** 律师费要先寄过通知的州（条文见 dues-notice-rules.mjs，读过原文）：只有北卡这条把“先寄到房子和登记地址、给 15 天”写成业主付律师费的前提。 */
const feeNotice = (/** @type {string} */ state, condo = false) => (state === 'North Carolina'
  ? `Send me the notice of attorneys' fees that ${duesRule(state, condo ? 'condo' : 'hoa')?.cite}(e) requires to be mailed first, and proof of the date and addresses it was mailed to. The law says I may not be required to pay those fees until that notice is given.`
  : 'Tell me which attorney\'s fees and costs are on the account, for what work, and under which written provision.');

/** 给董事会的几条。 @param {{ state: string, condo?: boolean, notice?: string, fixed?: boolean }} a */
export function fineLienAsks({ state, condo = false, notice = '', fixed = false }) {
  return [
    `Send me each notice and hearing notice for this matter, with the date, the address and the way it was sent, and proof of mailing.${state === 'North Carolina' ? ` Include the statement that ${condo ? 'N.C. Gen. Stat. §47C-3-116' : 'N.C. Gen. Stat. §47F-3-116'}(b) requires to be mailed to my home at least 15 days before the lien is filed.` : ''}${t(notice) ? ` ${NOTICE.reached(t(notice))}` : ''}`,
    'Send me the written decision from the hearing that set this fine. If there was no hearing, withdraw the fine, record a release of the lien, and remove the attorney\'s fees that came from it.',
    'Send me a copy of the recorded lien and a statement that lists assessments, fines, interest and attorney\'s fees separately.',
    feeNotice(state, condo),
    'Tell the attorney or collector in writing to pause until the board has answered this letter.',
    ...(fixed ? ['The violation is corrected, and I can send dated photos and the invoice. Put this on the agenda of the next board meeting, tell me the date, and vote on closing it without the daily charges.'] : []),
  ];
}

/** 给来信的律师或催收公司。 @param {{ state: string, condo?: boolean, hoaName?: string, name?: string, home?: string }} a */
export function fineLienCounselLetter({ state, condo = false, hoaName = '', name = '', home = '' }) {
  return [
    `To the attorney or collector for ${t(hoaName) || 'my homeowners association'}`,
    '',
    `Re: ${t(home) || 'the lien on my home'}`,
    '',
    'I dispute the fines behind this claim and its amount. I have written to the board and asked for the hearing decision and proof of notice.',
    ...fineLienLines(state, condo),
    '',
    'Please:',
    '1. Send me an itemized statement that lists assessments, fines, interest and attorney\'s fees separately.',
    '2. Send me the recorded lien, each notice you rely on, and proof of when and where each was mailed.',
    '3. Tell me what you plan to file, if anything, and in which court.',
    '4. Take no further step until the board has answered me.',
    '',
    'If you are collecting a debt covered by the Fair Debt Collection Practices Act, this is my written dispute and my request for verification under 15 U.S.C. §1692g(b).',
    '',
    'This letter is not an answer to any court papers. Please reply in writing.',
    ...[name, home].map(t).filter(Boolean).length ? ['', ...[name, home].map(t).filter(Boolean)] : [],
  ].join('\n');
}

/** 页面上先说的几步。 */
export function fineLienSteps(/** @type {string} */ state) {
  return [
    { title: 'Open the mail and watch for court papers', text: `If court papers come, they have their own deadline and these letters do not stop it: answer in time.${state === 'North Carolina' ? ' In North Carolina, whoever wins a court case over the debt can recover attorney\'s fees from the other side, so talk to a local lawyer before one starts.' : ' With a lien on your home, an hour with a local lawyer before then is worth it.'}` },
    { title: 'Fix the problem and prove the date', text: 'Take dated photos before and after, and keep the invoice. A daily fine can only run while the problem is there.' },
    { title: 'Send both letters the same day', text: 'The board can call off its attorney. The attorney needs to know the amount is disputed. Keep paying your regular assessments, so the debt stays about the fines only.' },
  ];
}
