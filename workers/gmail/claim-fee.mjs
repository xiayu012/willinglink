/* 管理公司要在月费之外另收一笔，常见的是抽保险理赔款的几成（2026-12-23，r/HOA 1hr8db6，麻州公寓，大面积漏水，物业发邮件说要收理赔总额的一成）。
 * 这笔钱不一定不对：盯一场大修确实费工夫，合同里也可能写了。要紧的是把两种活分开：
 *   一种是盯维修、交材料，按合同或另谈一个价；
 *   一种是替协会跟保险公司谈赔多少，还按成数拿钱，多数州这叫公共理赔师，要有执照。
 * 所以信不说物业违法，只问：合同哪一条、做哪些事、按小时或一口价是多少、谈赔款的人执照号是多少。没写进合同、董事会也没表决的，先不付。
 * 报案不能等：保单有报案和交损失证明的期限，费用谈不拢也要先报。
 * 第二封给协会的保险经纪：案子报了没有、理赔员是谁、保单付不付这笔管理费、赔款支票开给谁。董事会自己接上保险公司，物业就不再是唯一的传话人。
 * 56 个辖区读过，结论和原句在 law-sweeps/claim-help-license.mjs；这里只收读到原句的。
 * 不引的：俄克拉何马、罗得岛没读到“没有执照不得做”那一句；阿拉巴马、阿肯色、阿拉斯加、怀俄明的执照条文只管替保险公司做事的理赔员；南达科他没有这种执照；威斯康星只要外州人登记；美属萨摩亚只有定义。
 * 特拉华和华盛顿特区的定义写的是替“个人”投保人，协会算不算说不准，也不引。 */
import { human } from './dates.mjs';

const pub = 'a public adjuster license';
const adj = 'an adjuster license';
/** @type {Record<string, [cite: string, license: string]>} */
export const CLAIM_LICENSE = {
  Arizona: ['A.R.S. §20-321.01', adj],
  California: ['Cal. Ins. Code §15006', 'a public insurance adjuster license'],
  Colorado: ['C.R.S. §10-2-417', pub],
  Connecticut: ['Conn. Gen. Stat. §38a-725', pub],
  Florida: ['Fla. Stat. §626.854', pub],
  Georgia: ['O.C.G.A. §33-23-4', pub],
  Hawaii: ['HRS §431:9-201', adj],
  Idaho: ['Idaho Code §41-5803', pub],
  Illinois: ['215 ILCS 5/1515', pub],
  Indiana: ['Ind. Code §27-1-27-2', 'a public adjuster certificate from the insurance commissioner'],
  Iowa: ['Iowa Code §522C.4', pub],
  Kansas: ['K.S.A. §40-5503', pub],
  Kentucky: ['KRS §304.9-430', pub],
  Louisiana: ['La. R.S. §22:1693', pub],
  Maine: ['24-A M.R.S. §1411', adj],
  Maryland: ['Md. Code, Ins. §10-403', pub],
  Massachusetts: ['Mass. Gen. Laws ch. 175, §172', 'a public insurance adjuster license'],
  Michigan: ['MCL §500.1222', adj],
  Minnesota: ['Minn. Stat. §72B.03', pub],
  Mississippi: ['Miss. Code §83-17-503', pub],
  Missouri: ['Mo. Rev. Stat. §325.015', pub],
  Montana: ['MCA §33-17-301', adj],
  Nebraska: ['Neb. Rev. Stat. §44-9204', pub],
  Nevada: ['NRS §684A.040', adj],
  'New Hampshire': ['RSA §402-D:3', pub],
  'New Jersey': ['N.J.S.A. §17:22B-3', pub],
  'New Mexico': ['NMSA §59A-13-3', adj],
  'New York': ['N.Y. Ins. Law §2102', pub],
  'North Carolina': ['N.C. Gen. Stat. §58-33A-10', pub],
  'North Dakota': ['N.D.C.C. §26.1-26.8-03', pub],
  Ohio: ['Ohio Rev. Code §3951.02', 'a public insurance adjuster certificate'],
  Oregon: ['ORS §744.505', adj],
  Pennsylvania: ['63 P.S. §1602', pub],
  'South Carolina': ['S.C. Code §38-48-20', pub],
  Tennessee: ['Tenn. Code §56-6-903', pub],
  Texas: ['Tex. Ins. Code §4102.051', 'a public insurance adjuster license'],
  Utah: ['Utah Code §31A-26-201', adj],
  Vermont: ['8 V.S.A. §4793', adj],
  Virginia: ['Va. Code §38.2-1845.2', pub],
  Washington: ['RCW §48.17.060', adj],
  'West Virginia': ['W. Va. Code §33-12B-2', pub],
  'Puerto Rico': ['Rule 4 of the Puerto Rico Insurance Code regulations', adj],
  Guam: ['22 G.C.A. §15710', adj],
  'U.S. Virgin Islands': ['22 V.I.C. §752', adj],
  'Northern Mariana Islands': ['4 CMC §7303(f)', adj],
};
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
const numbered = (/** @type {string[]} */ xs) => xs.map((x, i) => `${i + 1}. ${x}`);

/** 执照那一问。没读到法律的州只问，不引。 */
export function licenseAsk(state = '') {
  const law = CLAIM_LICENSE[t(state)];
  return `Whether you will act for the association in working out or settling the amount with the insurer. If yes, send the name and license number of the person who will do it.${law ? ` In ${t(state)}, doing that for pay takes ${law[1]} (${law[0]}), unless an exception applies. If you rely on an exception, tell us which one.` : ' If no license is needed here, tell us why.'}`;
}

/** @param {{ company?: string, problems?: string, claim?: boolean, state?: string, alone?: boolean, hoaName?: string, name?: string, role?: string, due: string }} a */
export function feeLetter({ company = '', problems = '', claim = false, state = '', alone = false, hoaName = '', name = '', role = '', due }) {
  const sign = [name, role || (alone ? 'Director' : ''), hoaName].filter(Boolean);
  const by = human(due);
  return [
    company ? `To ${t(company)}` : 'To our management company', '',
    alone
      ? `I am a director${hoaName ? ` of ${t(hoaName)}` : ''} and I am writing in that role only, about the extra fee you have asked for.`
      : `I am writing on behalf of the Board of Directors${hoaName ? ` of ${t(hoaName)}` : ''} about the extra fee you have asked for.`,
    ...(t(problems) ? ['', `What we were told: ${t(problems)}.`] : []),
    '',
    `Please send every director, by ${by}:`,
    ...numbered([
      'The section of our management agreement, or of its fee schedule, that sets this fee. If the agreement does not set it, please say so.',
      `Each task the fee pays for, who will do it, and which of those tasks the monthly fee already covers.${claim ? ' Please price reporting the claim and sending papers separately from supervising the repairs.' : ''}`,
      `A price for the same work by the hour with a maximum, and as one flat amount${claim ? ', next to what the percentage would come to on today\'s estimate' : ''}.`,
      ...(claim ? [
        licenseAsk(state),
        'Whether the insurer will pay any part of this fee. If not, it comes out of the money meant for the repairs, or from the owners.',
      ] : []),
      'Any payment you get from, or tie you have to, a contractor, consultant or adjuster you suggest for this work.',
    ]), '',
    'There may be real work here, and the board should pay a fair price for work the agreement does not cover. It has to be able to see what it is paying for.', '',
    ...(claim ? ['Please do not hold up the claim over this. If the loss has not been reported, report it today. Send every director the claim number, the adjuster\'s name and contact, and each letter from the insurer. Claim payments go to the association\'s own account.', ''] : []),
    `${alone ? 'I am asking that this go on the agenda of the next board meeting, with other prices for the same work.' : 'The board will take this up at its next meeting, with other prices for the same work.'} Unless the agreement sets the fee, it needs a recorded vote of the board first. Until one of those is shown, please do not charge it or take it out of ${claim ? 'claim money' : 'association money'}.`,
    '', alone ? 'Please reply to all directors.' : 'Please reply to this email.',
    ...(sign.length ? ['', ...sign] : []),
  ].join('\n');
}

/** 给协会的保险经纪。只有跟理赔有关才发。 */
export function claimAgentLetter({ company = '', alone = false, hoaName = '', name = '', role = '' } = {}) {
  const sign = [name, role || (alone ? 'Director' : ''), hoaName].filter(Boolean);
  const mgr = `our management company${t(company) ? `, ${t(company)}` : ''}`;
  return {
    title: 'To the association\'s insurance agent: where the claim stands and what the policy pays',
    recipient: 'The association\'s insurance agent or broker',
    subject: 'Our association\'s claim: status, contact and what the policy pays',
    watch: true,
    body: [
      `I am ${alone ? 'a director' : 'writing for the board'} of ${hoaName ? t(hoaName) : 'an owners\' association you insure'}. We have a property claim, or are about to make one, and the directors need to follow it themselves. Please tell us:`, '',
      ...numbered([
        // 董事一个人写的，不能替董事会报案，只问怎么报、最晚哪天。
        `Whether the loss has been reported, on what date, the claim number, and the adjuster\'s name and direct contact. If it has not been reported, ${alone ? 'tell us who may report it, how, and by what date' : 'please report it now, or tell us today how to do it'}.`,
        'What the association must send, and the date for each item, including any proof of loss.',
        'Whether the policy pays for preparing the claim or for supervising the repairs. If it does, the section and the limit.',
        `Whether the insurer would pay a fee that ${mgr}${t(company) ? ',' : ''} charges as a percentage of the claim.`,
        'Whose name goes on the claim payments. They should be payable to the association.',
        'The association\'s claims for the last five years, and what this one may do to the renewal and the deductible.',
      ]), '',
      'Please copy every director on letters about this claim, not only the manager.',
      ...(sign.length ? ['', ...sign] : []),
    ].join('\n'),
  };
}

/** 他说的是物业要抽理赔款的几成，或办理赔另收费：AI 选成“没做好”时改过来，并勾上“跟理赔有关”。 */
export const claimFeeSaid = (/** @type {string} */ said) => /(?:\d+(?:\.\d+)?\s?%|\bper ?cent(?:age)?\b|\bfees?\b|\bcharg\w+)[^.!?\n]{0,80}\b(?:insurance|total|water|the|our|a)\b[^.!?\n]{0,20}\bclaims?\b|\bclaims?\b[^.!?\n]{0,80}(?:\d+(?:\.\d+)?\s?%|\bper ?cent(?:age)?\b|\bextra fee\b|\bcharg(?:e|es|ing) (?:us|a fee)\b)/i.test(said);
