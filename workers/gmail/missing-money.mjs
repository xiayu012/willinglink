// 董事在账上看到像是私人开销的钱（读帖 2026-12-23，r/HOA 1xiys5q：弗吉尼亚联排小区，新当选的副会长看到协会的卡在付流媒体、车险、上网费和餐馆，
// 每月 500 多美元，还有几笔取现；卡和账户都在会长手里，董事会三比二护着会长，司库说过一次被压了回去，协会律师没回信）。
// 什么时候算完：每一笔有了收据或者还了回来，保险公司赔了不还的部分，账户换成两个人批、每月对账单发给每位董事，下一次选举由业主决定谁留下。
// 站两边想：上网费可能是大门或摄像头用的，餐费可能是开会报销，薪水也许真的表决过。所以信里只列付款，问用途，不说偷。
// 大家只想到报警和律师。还有一方最有理由去查清楚：协会买的“内部人盗窃”保险。它会赔给协会，自己派人查；这类保单常有发现后多久要通知的期限，拖着不说可能赔不到。
//  - 所以第一封写给保险代理人：可能有一笔损失，请立案、给保单、说清期限。一位董事就能发，不用先过那三票。
//  - 第二封才给全体董事：要收据、停卡、两人批、请外面的会计。先存好对账单再发，免得证据没了。
//  - 不写“还钱就不报警”：拿报警换钱，自己会惹上麻烦。
// 各州要不要协会买这种保险：56 个辖区查过，见 law-sweeps/fidelity-cover.mjs。范围各不相同，所以信里一律写“我的理解是……如果管得到我们”。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const RECEIPT_DAYS = 10;
/** 引用；第二项是条文写明的范围，没有就空。 @type {Record<string, { hoa?: [string, string?], condo?: [string, string?] }>} */
export const FIDELITY = {
  California: { hoa: ['Civil Code §5806'], condo: ['Civil Code §5806'] },
  Colorado: { hoa: ['C.R.S. §38-33.3-313(10)', 'with thirty or more units whose owners or employees handle the money'], condo: ['C.R.S. §38-33.3-313(10)', 'with thirty or more units whose owners or employees handle the money'] },
  Connecticut: { hoa: ['Conn. Gen. Stat. §47-255(a)(4)'], condo: ['Conn. Gen. Stat. §47-255(a)(4)'] },
  Delaware: { hoa: ['25 Del. C. §81-313(a)(3)'], condo: ['25 Del. C. §81-313(a)(3)'] },
  Florida: { hoa: ['Fla. Stat. §720.3033(5)'], condo: ['Fla. Stat. §718.111(11)(h)'] },
  Hawaii: { condo: ['HRS §514B-143(a)(3)', 'with more than five homes'] },
  Illinois: { hoa: ['765 ILCS 160/1-55', 'with 30 or more units'], condo: ['765 ILCS 605/12(a)(3)', 'with 6 or more homes'] },
  Louisiana: { condo: ['La. R.S. §9:1123.113(A)'] },
  Maryland: { hoa: ['Md. Code, Real Property §11B-111.6(c)'], condo: ['Md. Code, Real Property §11-114.1(c)'] },
  Massachusetts: { condo: ['M.G.L. c. 183A, §10(h)', 'with more than ten units'] },
  Mississippi: { hoa: ['Miss. Code §79-11-759(1)', 'whose board has not voted against it'], condo: ['Miss. Code §79-11-759(1)', 'whose board has not voted against it'] },
  Nevada: { hoa: ['NRS §116.3113(1)(c)'], condo: ['NRS §116.3113(1)(c)'] },
  Ohio: { hoa: ['Ohio Rev. Code §5312.06(B)(4)'], condo: ['Ohio Rev. Code §5311.16(C)(1)'] },
  Oregon: { hoa: ['ORS §94.675(7)'], condo: ['ORS §100.435(12)'] },
  Tennessee: { hoa: ['Tenn. Code §66-27-902'], condo: ['Tenn. Code §66-27-902'] },
  Vermont: { hoa: ['27A V.S.A. §3-113(a)(3)'], condo: ['27A V.S.A. §3-113(a)(3)'] },
  Virginia: { hoa: ['Va. Code §55.1-1827(B)'], condo: ['Va. Code §55.1-1963(B)'] },
  Washington: { hoa: ['RCW §64.90.470(1)(c)'], condo: ['RCW §64.90.470(1)(c)'] },
};
/* 田纳西那条 2027 年 1 月 1 日才生效，之前不引。 */
const FROM = { Tennessee: '2027-01-01' };
/** 该州要求协会有这种保险时的那一句；没有就空。 */
export function fidelityLine(/** @type {string} */ state, condo = false, today = fineToday()) {
  const r = FIDELITY[state]?.[condo ? 'condo' : 'hoa'];
  if (!r || (FROM[/** @type {keyof typeof FROM} */ (state)] ?? '') > today) return '';
  return `As I read it, ${r[0]} tells associations ${r[1] ? `${r[1]} ` : ''}to keep insurance or a bond against theft by the people who handle their money. If that covers us and there is no such policy, please say so in your answer.`;
}
/** 哪些州的公寓和小区不一样，页面才多问一句。 */
export const fidelitySplit = (/** @type {string} */ state) => { const r = FIDELITY[state]; return Boolean(r) && String(r.hoa) !== String(r.condo); };

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const list = (/** @type {unknown} */ x) => String(x ?? '').split(/\n+|\s*;\s*/).map((l) => t(l.replace(/^\s*[-*•]\s*/, ''))).filter(Boolean).map((l) => `- ${l[0].toUpperCase()}${l.slice(1)}`);

/** @typedef {{ charges?: string, total?: string, since?: string, holder?: string, treasurer?: string, policy?: string, state?: string, condo?: boolean, hoaName?: string, name?: string, role?: string, contact?: string, today?: string }} Money */
const sign = (/** @type {Money} */ a) => { const x = [t(a.name), t(a.role) || 'Director', t(a.hoaName), t(a.contact)].filter(Boolean); return ['', ...x]; };
const found = (/** @type {Money} */ a) => [...list(a.charges), ...(t(a.total) ? [`- Together about ${t(a.total)}`] : [])];

/** 第一封：给协会的保险代理人或保险公司。 @param {Money} a */
export function lossNoticeLetter(a) {
  const today = a.today || fineToday();
  const items = found(a);
  const law = fidelityLine(t(a.state), a.condo === true, today);
  return [
    'To the insurance agent and the insurer of our association', '',
    `I am a director of ${t(a.hoaName) || 'our association'}. Please treat this letter as notice of a possible loss under our crime, fidelity or employee dishonesty coverage${t(a.policy) ? ` (${t(a.policy)})` : ''}.`, '',
    `While reading the association's bank records I found payments that I cannot match to association business${t(a.since) ? `, going back to ${t(a.since)}` : ''}${items.length ? ':' : '.'}`,
    ...(items.length ? ['', ...items] : []), '',
    'I do not know the explanation. There may be a good one, and I am not accusing anyone. I am writing now so that the association does not lose its cover by waiting.', '',
    'Please:',
    '1. Confirm in writing the date you received this and the claim or file number.',
    '2. Send me the policy that covers dishonest acts by directors, officers and managers: the limit, the deductible and the full wording.',
    '3. Tell me the deadline for giving notice, the deadline for the proof of loss, and what you need with each.',
    '4. Tell me which records we must keep, and whether you will send your own investigator or accountant.',
    '5. If the notice has to come from another officer or from the board, tell me so, and keep this one on file as the first notice.', '',
    ...(law ? [law, ''] : []),
    `Please answer me directly${t(a.treasurer) ? ` with a copy to ${t(a.treasurer)}` : ''}, and not through the association's shared email or mailbox. A copy of the bank records is ready for you.`,
    ...sign(a),
  ].join('\n');
}

/** 第二封：给全体董事。先发保险那封、存好对账单再发。 @param {Money} a */
export function receiptsMemo(a) {
  const due = human(addDays(a.today || fineToday(), RECEIPT_DAYS));
  const items = found(a);
  return [
    'To every director', '',
    `As a director I have to be able to explain what our owners' money pays for. I went through the bank records and cannot match these payments to anything the board approved${t(a.since) ? `, going back to ${t(a.since)}` : ''}${items.length ? ':' : '.'}`,
    ...(items.length ? ['', ...items] : []), '',
    'Some of them may have a simple answer. If so, the receipt will show it, and I will say so in the minutes.', '',
    `Please send every director, by ${due}, the receipt and the association purpose for each payment, and the minutes where the board approved it. I also ask the board to vote, by name and in the minutes, that:`,
    '1. No one uses the association\'s card or takes cash until these payments are explained. Regular bills are paid by check or transfer.',
    '2. Every payment needs two directors who are not related and do not share a home, and the bank sends the statements to every director each month.',
    '3. An accountant from outside our community reviews the last 24 months and reports to all directors at once.',
    '4. Anything that turns out to be personal is paid back to the association by a set date.',
    '5. A director whose payments are in question does not vote on these points.', '',
    'Please do not delete or change any record, email or account.', '',
    `If this is not on the agenda of a board meeting by ${due}, I will ask that my request and each director's answer go into the minutes, and the owners can ask for the same records themselves.`,
    ...sign(a),
  ].join('\n');
}
