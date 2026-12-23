// 从来没寄过账单的旧会费，忽然要一次补齐（读帖 2026-12-23，r/HOA 1pxf09r，华州：2020 年从开发商手里买的，五年没收到一封信，
// 2025 年 10 月网上余额是 0；开完预算会，物业先补了一整年，再说要算回 2020 年过户那天）。
// 站两边想：章程里写了会费，没寄账单多半不等于不欠，协会这些年也真花了钱扫雪剪草。可是欠的前提是那一年真的定过会费：
// 预算和董事会的表决在协会手里，请它拿出来。每一户都漏了，还是只有他，也只有协会知道。
// 太久以前的，很多州写明留置权最晚几年内要去执行；宾州和华州连打官司要钱也一起管。信里只写读过原句的州，56 个辖区见 law-sweeps/old-dues-lien.mjs。
//  - 期限多数只管留置权，不等于这笔钱不用还，信里和步骤里都照实说。
//  - 只从“到期那天”算起的才写进信。从登记那天算起的（纽约、佛州、俄亥俄、北卡、爱达荷、密西西比、路易斯安那）对没登记过的旧账没有用，不写。
//  - 佐治亚独栋小区 2027-01-01 起四年改成六年（2026 年 SB 406）；那部法只管自己选择加入的小区。
//  - 俄克拉何马的 os60.pdf 在本地库里混进了西弗吉尼亚的条文，读到“三年”的那一段不是俄州的法。
import { fineToday } from './fine-dispute.mjs';

/** @typedef {{ cite: string, years: string, start?: string, from?: string, debt?: boolean, only?: string, file?: boolean }} Rule */
const r = (/** @type {string} */ cite, /** @type {string} */ years, /** @type {Partial<Rule>} */ more = {}) => ({ cite, years, ...more });
const both = (/** @type {Rule} */ x) => ({ hoa: x, condo: x });

/** @type {Record<string, { hoa?: Rule, condo?: Rule }>} */
const LIMITS = {
  Alabama: { condo: r('Ala. Code §35-8A-316(e)', 'three years') },
  Alaska: both(r('AS §34.08.470(e)', 'three years')),
  Arizona: { hoa: r('A.R.S. §33-1807(G)', 'six years'), condo: r('A.R.S. §33-1256(G)', 'six years') },
  Colorado: both(r('C.R.S. §38-33.3-316(5)', 'six years')),
  Connecticut: both(r('Conn. Gen. Stat. §47-258(e)', 'three years')),
  Delaware: both(r('25 Del. C. §81-316(e)', 'three years')),
  'District of Columbia': { condo: r('D.C. Code §42-1903.13(e)', 'three years') },
  Georgia: {
    hoa: r('O.C.G.A. §44-3-232(c)', 'four years', { only: 'If this community is under the Georgia Property Owners\' Association Act: ' }),
    condo: r('O.C.G.A. §44-3-109(c)', 'four years'),
  },
  Hawaii: { hoa: r('HRS §421J-10.5(a)', 'six years'), condo: r('HRS §514B-146(a)', 'six years') },
  Kentucky: { condo: r('KRS §381.9193(5)', 'five years') },
  Maine: { condo: r('33 M.R.S. §1603-116(e)', 'six years') },
  Maryland: both(r('Md. Code, Real Prop. §14-203(a)', 'two years', { file: true })),
  Minnesota: both(r('Minn. Stat. §515B.3-116(d)', 'three years')),
  Missouri: { condo: r('RSMo §448.3-116(5)', 'three years') },
  Nebraska: { hoa: r('Neb. Rev. Stat. §52-2001(4)', 'three years'), condo: r('Neb. Rev. Stat. §76-874(d)', 'three years') },
  Nevada: both(r('NRS §116.3116(10)', 'three years', { start: 'a notice of default is recorded or a court case to enforce the lien is started' })),
  'New Hampshire': { condo: r('RSA §356-B:46(III)', '6 months', { file: true }) },
  'New Mexico': { condo: r('NMSA §47-7C-16(D)', 'three years') },
  Oregon: { hoa: r('ORS §94.709(4)', 'six years', { start: 'steps to enforce it are taken' }) },
  Pennsylvania: { hoa: r('68 Pa.C.S. §5315(e)', 'four years', { debt: true }), condo: r('68 Pa.C.S. §3315(d)', 'four years', { debt: true }) },
  'Rhode Island': { condo: r('R.I. Gen. Laws §34-36.1-3.16(e)', 'six years') },
  Vermont: both(r('27A V.S.A. §3-116(f)', 'three years')),
  Virginia: { hoa: r('Va. Code §55.1-1833(B)', '12 months', { file: true }), condo: r('Va. Code §55.1-1966(C)', '90 days', { file: true }) },
  Washington: {
    hoa: r('RCW §64.90.485(9)', 'six years', { debt: true, only: 'If this community was created on or after July 1, 2018, or adopted chapter 64.90: ' }),
    condo: r('RCW §64.34.364(8)', 'three years', { debt: true, only: 'If this condominium is governed by chapter 64.34: ' }),
  },
  'West Virginia': both(r('W. Va. Code §36B-3-116(d)', 'three years')),
  Wisconsin: { condo: r('Wis. Stat. §703.165(3)', '2 years', { file: true }) },
};
export const OLD_DUES_STATES = Object.keys(LIMITS);

/** @returns {Rule | null} */
export function oldDuesRule(/** @type {string} */ state, condo = false, today = fineToday()) {
  const rule = LIMITS[state]?.[condo ? 'condo' : 'hoa'] ?? null;
  return rule && state === 'Georgia' && !condo && today >= '2027-01-01' ? { ...rule, years: 'six years' } : rule;
}

const law = (/** @type {Rule} */ x, /** @type {string} */ state) => {
  if (state === 'Maryland') return `${x.cite} requires written notice to me within ${x.years} of the missed payment before a lien can be created.`;
  if (x.file) return `${x.only ?? ''}${x.cite} requires a lien for unpaid assessments to be filed within ${x.years} after the assessment became due.`;
  const start = x.start ?? 'proceedings to enforce it are started';
  return x.debt
    ? `${x.only ?? ''}${x.cite} ends ${state === 'Washington' ? 'both the lien and my personal liability for an assessment' : 'the lien for an assessment'} unless proceedings to enforce the lien or collect the debt are started within ${x.years} after it became due.`
    : `${x.only ?? ''}under ${x.cite}, a lien for an unpaid assessment ends unless ${start} within ${x.years} after it became due.`.replace(/^under/, 'Under');
};

/** 给协会的几条。 @param {{ state?: string, condo?: boolean, today?: string }} a */
export function oldDuesAsks({ state = '', condo = false, today = fineToday() } = {}) {
  const rule = oldDuesRule(state, condo, today);
  return [
    'Send me the recorded declaration or other document that makes my home a member and lets the association charge these dues, with the date it was recorded.',
    'For each year you are asking for, send me the budget, the vote that set the dues for that year, the date they became due, and how owners were told. If no dues were set for a year, take that year off.',
    'Send me each bill or notice for these amounts, with the date and the address it was sent to. Where none was sent, please remove the late fees, interest and legal costs for that time.',
    'Tell me whether other homes were also not billed for those years, and whether they are being asked for the same years on the same terms.',
    'Send me any statement the association or the seller gave for my purchase about dues, and explain any balance you showed me since then that does not match what you ask for now.',
    `${rule ? `${law(rule, state)} Apply that to each amount and take out what is too old.` : 'Some of these amounts may be too old to collect.'} Have the association's attorney tell us in writing how far back it can still go${rule && !rule.debt ? ', for the lien and for the debt itself' : ''}, and why.`,
    // 不许信里先认账：加州这类地方，书面承认或答应付，会让过了时效的旧账重新起算（读帖 1x09lib：小区没寄过账单，要补十二年）。
    'If any of these old dues turn out to be owed, I will ask to pay them in installments. This letter does not admit that they are owed or promise to pay them.',
  ];
}

/** 页面上的一步。 */
export function oldDuesStep(/** @type {string} */ state, condo = false, today = fineToday()) {
  const rule = oldDuesRule(state, condo, today);
  return {
    title: 'Pay from now on, and settle the old years separately',
    text: `Ask for the amount for the current period and pay it on time. Not getting a bill usually does not cancel dues that were properly set, so aim for the right years, no late fees and time to pay.${rule ? ` ${law(rule, state).replace('my personal', 'your personal').replace('notice to me', 'notice to you')}${rule.debt ? '' : ' That is about the lien on your home. The money itself can have a different time limit.'}` : ''} Before you pay or sign anything for the oldest years, ask a local lawyer: in some places a payment or a written promise starts the time again.`,
  };
}
