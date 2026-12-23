// “供应商欠协会的钱，不回信不接电话”（2026-12-23，r/HOA 12hsqcd：西雅图 12 户自管公寓，电梯公司该退的款一直不退，
// 会长时间和耐心都用完了，想交给催收公司）。原来的功能都是业主对协会，或者协会对业主；协会自己被供应商欠钱，没有信。
// 事情算完的样子：钱退回协会账户，或者对方书面说清哪里不同意，或者小额法庭开了庭。
// 不要一上来就找催收公司：它要抽成；一封带账目和日期的正式催款信、发牌部门和小额法庭都便宜得多。
// 对供应商公平：可能人换了、公司卖了、或者它认为有费用该扣，所以请它给出算法，也接受部分没有争议的先退。
// 不引法条，不说对方诈骗或违法；执照和保证金只说“会去问”，各州各行不一样。小额法庭谁能替协会出面，用 violation-rules.mjs 已经查过的那一句。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const REFUND_DAYS = 14;
export const REFUND_WHY = {
  cancelled: 'We cancelled, or the contract ended',
  notdone: 'We paid for work they did not do',
  double: 'We paid twice or too much',
  promised: 'They agreed to a refund and did not pay it',
};
const WHY = {
  cancelled: 'The contract ended, and the part we had already paid for was not used.',
  notdone: 'We paid for work that was not done.',
  double: 'We paid twice, or more than the amount due.',
  promised: 'Your company agreed to this refund and has not paid it.',
};
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? (/[!?]$/.test(s) ? s : `${s}.`) : ''; };
const money = (/** @type {unknown} */ x) => { const n = Number(String(x ?? '').replace(/[$,\s]/g, '')); return n > 0 ? `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}` : ''; };
const signed = (/** @type {RefundFacts} */ a) => { const l = [[t(a.name), t(a.role)].filter(Boolean).join(', '), t(a.hoaName)].filter(Boolean); return l.length ? ['', ...l] : []; };

/** @typedef {{ vendor?: string, amount?: string, why?: string, story?: string, papers?: string, tries?: string, payTo?: string, license?: string, hoaName?: string, name?: string, role?: string, today?: string }} RefundFacts */

export function vendorRefundLetter(/** @type {RefundFacts} */ a) {
  const due = human(addDays(a.today || fineToday(), REFUND_DAYS));
  const amt = money(a.amount);
  return [
    `To ${t(a.vendor) || 'the owner or accounts manager'}`,
    '',
    `Final request: refund owed to ${t(a.hoaName) || 'our association'}`,
    '',
    `Your company owes ${t(a.hoaName) || 'our association'} a refund${amt ? ` of ${amt}` : ''}.${a.why && a.why in WHY ? ` ${WHY[/** @type {keyof typeof WHY} */ (a.why)]}` : ''}`,
    ...(t(a.story) ? [`What happened: ${sentence(a.story)}`] : []),
    ...(t(a.papers) ? [`Our records: ${sentence(a.papers)} Copies are attached.`] : []),
    ...(t(a.tries) ? [`We have already asked: ${sentence(a.tries)}`] : []),
    '',
    `By ${due}, please do one of these:`,
    `1. Pay the refund${t(a.payTo) ? `: ${t(a.payTo)}` : ' by check to the association at the address on our account'}.`,
    '2. If you think a different amount is right, send your calculation with the invoices and work records behind it, and pay the part you do not dispute.',
    '3. If someone else now handles this, or the company was sold, give us that person\'s name, email and phone number.',
    '',
    `If we have none of these by ${due}, the board will file a claim in small claims court or give the account to a lawyer or collection agency. We will also ask the office that licenses your trade how to file a complaint and whether a bond covers this${t(a.license) ? ` (license ${t(a.license)})` : ''}.`,
    '',
    'Until this is settled, please keep all contracts, invoices, payments and messages about our account.',
    ...signed(a),
  ].join('\n');
}

/** 第二封：给发执照的部门。只问怎么投诉、有没有保证金，不下结论。 */
export function vendorLicenseInquiry(/** @type {RefundFacts} */ a) {
  const amt = money(a.amount);
  return [
    'Hello,',
    '',
    `I am writing for ${t(a.hoaName) || 'a homeowners or condominium association'}. ${t(a.vendor) || 'A company in a trade you license'}${t(a.license) ? ` (license ${t(a.license)})` : ''} owes the association a refund${amt ? ` of ${amt}` : ''} and has not answered our requests.`,
    ...(t(a.story) ? [`What happened: ${sentence(a.story)}`] : []),
    '',
    'Please tell me:',
    '1. Whether the company is licensed now, under which name and number, and the address on file.',
    '2. Whether it has a bond, who issued it, and whether an unpaid refund can be claimed against it.',
    '3. How to file a complaint, what to attach, and any time limit for a complaint or a bond claim.',
    '4. If this is not your office\'s matter, which office it is.',
    ...signed(a),
  ].join('\n');
}
