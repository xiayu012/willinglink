// 协会的保险今天就没有（2026-12-23，r/HOA 1itn42b）：得州公寓业主卖房，下周一过户，贷款公司说协会没有 hazard insurance；
// 网页上两份保单都写着有效，协会先说不清楚，后来承认三周前就停了，原来是保费没付，会费照收。
//
// 原来的信只管“断过保，请交代”，给 14 天。今天没有保的时候，先后要倒过来：先把保险接上（漏付的先补交，请保险公司恢复；不行就马上另买），
// 当天告诉每一户（他们自己的保险公司要知道），再问钱去哪了、通知谁收的。董事会可能也是刚知道，保费多半由物业付，所以不说谁失职。
//
// 最有用的一条在保险公司那头：很多州的法写明，业主书面要，保险公司就得直接给他一张保险证明；有了证明的业主，以后退保通知也得寄给他。
// 所以第二封信写给协会的保险经纪或保险公司，不经过说不清楚的物业。贷款公司等证明、怕快断保的，也用得上这一封。
// 退保前要先通知协会若干天：说明协会事先收到过书面通知，可以问是哪天、谁收的；没寄过，退保算不算数就要保险公司回答。
// 56 个辖区读过，见 law-sweeps/insurance-certificate.mjs。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { coverLaw } from './insurance-lapse.mjs';

export const OFF_DAYS = 2;
export const OFF_PAPER_DAYS = 14;

/**
 * days：退保或不续保前，通知寄给协会之后要等几天。owners：拿了证明的业主也要收到这份通知。cert：业主要，保险公司就得给证明。
 * condo：只管公寓。
 * @typedef {{ cite: string, days?: number, owners?: boolean, cert?: boolean, condo?: boolean }} CertLaw
 */
const full = (/** @type {string} */ cite, condo = false, days = 30) => ({ cite, days, owners: true, cert: true, condo });
/** @type {Record<string, CertLaw>} */
export const CERT_LAW = {
  Alabama: full('Ala. Code §35-8A-313(g)', true),
  Alaska: full('Alaska Stat. §34.08.440(g)'),
  Arizona: full('A.R.S. §33-1253(H)', true),
  Colorado: full('C.R.S. §38-33.3-313(8)'),
  Connecticut: full('Conn. Gen. Stat. §47-255(g)', false, 60),
  Delaware: full('25 Del. C. §81-313(g)'),
  'District of Columbia': full('D.C. Code §42-1904.01(h)', true),
  Louisiana: full('La. R.S. §9:1123.112(F)', true),
  Maine: full('33 M.R.S. §1603-113(g)', true, 20),
  Maryland: { cite: 'Md. Code, Real Prop. §11-114(f)(1)', cert: true, condo: true },
  Minnesota: full('Minn. Stat. §515B.3-113(g)', false, 60),
  Missouri: full('Mo. Rev. Stat. §448.3-113(7)', true),
  Nebraska: full('Neb. Rev. Stat. §76-871(g)', true),
  Nevada: full('NRS §116.31133(3)'),
  'New Mexico': full('NMSA §47-7C-13(G)', true),
  'North Carolina': full('N.C. Gen. Stat. §47C-3-113(g) (condominiums) and §47F-3-113(f) (planned communities)'),
  Pennsylvania: full('68 Pa.C.S. §3312(f) (condominiums) and §5312(g) (planned communities)'),
  'Rhode Island': full('R.I. Gen. Laws §34-36.1-3.13(g)', true),
  Tennessee: { cite: 'Tenn. Code §66-27-413(g)', cert: true, condo: true },
  Texas: { cite: 'Tex. Prop. Code §82.111(h)', days: 30, condo: true },
  Utah: { cite: 'Utah Code §57-8-43(9)(l) (condominiums) and §57-8a-405(12) (community associations)', cert: true },
  Vermont: { cite: '27A V.S.A. §3-113(g)', cert: true, owners: true },
  Washington: { cite: 'RCW §64.90.470(7) and §64.34.352(6)', cert: true },
  'West Virginia': full('W. Va. Code §36B-3-113(g)'),
  'Northern Mariana Islands': full('Public Law 3-86, §3-112(f)', true),
};

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const sign = (/** @type {string[]} */ ...xs) => { const s = xs.map(t).filter(Boolean); return s.length ? ['', ...s] : []; };
const has = (/** @type {string[] | undefined} */ w, /** @type {string[]} */ ...ks) => ks.some((k) => (w ?? []).includes(k));

/** 写给协会：退保之前保险公司先通知过你们。 */
export function cancelNoticeLine(state = '') {
  const s = CERT_LAW[state];
  if (!s?.days) return '';
  return `${s.condo ? 'For a condominium, under' : 'Under'} ${s.cite}, the insurer may not cancel or refuse to renew the association's policy until ${s.days} days after it mailed notice to the association. If that notice came, please tell me the date and who received it. If it never came, please ask the insurer in writing whether the cancellation counts.`;
}

/** 今天没有保险时给董事会和物业的信。 @param {any} a */
export function insuranceOffLetter({ state = '', needBy = '', premium = '', selling = false, heard = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const by = human(addDays(today, OFF_DAYS));
  const later = human(addDays(today, OFF_PAPER_DAYS));
  const law = [...coverLaw(state, { gone: true }), cancelNoticeLine(state)].filter(Boolean);
  return [
    `To the Board of Directors and the manager${t(hoaName) ? `, ${t(hoaName)}` : ''}`, '',
    'URGENT: I understand the association may have no property insurance on the buildings right now.',
    ...(t(heard) ? [`What I have been told: ${t(heard)}.`] : []),
    ...(selling ? [`The sale of my home is on hold because of this${t(needBy) ? `, and the lender needs proof of coverage by ${t(needBy).replace(/^by /i, '')}` : ''}.`] : t(needBy) ? [`I need proof of coverage by ${t(needBy).replace(/^by /i, '')}.`] : []),
    'This affects every home here. A fire tonight might not be paid for, and nobody can easily sell or refinance until it is fixed. The board may have only just learned of it, so let us fix it first and look at how it happened afterward.',
    '', `By ${by}, please:`,
    '1. Have the insurance agent confirm in writing, for each policy (property and fire, wind and hail, flood if there is one, general liability), whether it is in force today. If one is not, the date it ended and the reason.',
    '2. If a payment was missed, pay it now and ask the insurer in writing to reinstate the policy with no gap. If it will not, have the agent start new coverage. Send me the binder or certificate the same day.',
    '3. If there is not enough money for the premium, hold an emergency board meeting, tell owners the amount that is missing, and decide how to raise it.',
    `4. Write to every owner${state === 'Texas' ? ' and lienholder' : ''}: the dates without coverage and what is not covered today, so that each home can call its own insurer.`,
    `5. Send me the agent's name, phone and email, and permission for the agent to answer me${selling ? " and the buyer's lender" : ''} directly.`,
    ...(law.length ? ['', ...law] : []),
    '', `Then, by ${later}:`,
    `6. Send me the cancellation or nonrenewal notice, the premium bills for the last 12 months and proof of what was paid. Owners have kept paying assessments that include this insurance${t(premium) ? ` (now about ${t(premium)})` : ''}.`,
    '7. At the next board meeting, decide that insurance notices go to two board members as well as the manager, and that the monthly report shows each premium as paid.',
    '', `If I have no answer to items 1 and 2 by ${by}, I will tell the other owners what I know so that they can protect their homes, and I will ask them to join me in calling an owners' meeting.${selling ? ' I am keeping a record of what this delay costs me.' : ''}`,
    '', 'Please reply to this email.', ...sign(name, home),
  ].join('\n');
}

/** 第二封：协会的保险经纪或保险公司。没有保险、怕快断、断过、贷款公司要证明时才有。 @param {any} a */
export function certificateLetter({ worries = /** @type {string[]} */ ([]), state = '', lender = '', needBy = '', hoaName = '', name = '', home = '' } = {}) {
  if (!has(worries, 'off', 'lapse', 'lapsed', 'lender')) return null;
  const s = CERT_LAW[state];
  const gone = has(worries, 'off', 'lapsed');
  let n = 0;
  const ask = (/** @type {string} */ x) => `${++n}. ${x}`;
  return {
    title: "To the association's insurance agent: send me the certificate directly",
    recipient: "The association's insurance agent or insurance company",
    subject: `Certificate of insurance request${t(hoaName) ? `: ${t(hoaName)}` : ''}`,
    watch: false,
    body: [
      'Hello,', '',
      `I own a home${t(home) ? ` (${t(home)})` : ''} in ${t(hoaName) || 'an owners\' association that you insure'}. I am writing about the association's own policies, not mine.`,
      ...(s?.cert ? [`${s.condo ? 'For a condominium, under' : 'Under'} ${s.cite}, an insurer that has issued the association's policy must issue a certificate or memorandum of insurance to any owner who asks. This is my written request.`] : []),
      '', `Please send me${t(needBy) ? `, by ${t(needBy).replace(/^by /i, '')}` : ' this week'}:`,
      ask(`A certificate or memorandum of insurance for each policy: property, wind and hail, flood if there is one, and general liability. Show the policy number, the dates, the limits and the deductible${t(lender) ? `, made out so that ${t(lender)} can use it` : ''}.`),
      ...(s?.owners
        ? [ask(`Confirmation that you have me on record as a certificate holder at this address, so that ${s.days ? 'any cancellation or nonrenewal notice' : 'insurance notices'} the law requires ${s.days ? 'will be mailed to me too' : 'come to me too'}.`)]
        : []),
      ...(gone ? [
        ask('If any policy is no longer in force: the date it ended, the reason, and the date you mailed notice of that to the association.'),
        ask('Whether it can be reinstated without a gap, what you need for that, and the last day to do it. If it cannot, the earliest date new coverage could start.'),
      ] : []),
      '', 'If you can answer only the association on some of this, please tell me which points today, and I will ask the board to give you permission.',
      ...sign(name, home),
    ].join('\n'),
  };
}

/** 请邻居一起签的几条：只讲把保险接上，不带这一家的卖房。 */
export function insuranceOffJointItems(/** @type {string[]} */ worries = []) {
  if (!has(worries, 'off')) return [];
  return [
    'Put full property and liability insurance back in force now, by paying any missed premium or starting new coverage',
    'Tell every owner in writing the dates without coverage and what is not covered today',
    'Hold an emergency meeting if there is not enough money for the premium, and show owners the amount',
    'Show owners the cancellation notice and what was paid toward the premium in the last 12 months',
    'Send future insurance notices to two board members as well as the manager',
  ];
}
