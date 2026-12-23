import assert from 'node:assert/strict';
import { boardDuesNoticeLetter } from './board-dues-notice.mjs';

const blank = boardDuesNoticeLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§|lien|attorney|lawyer|foreclos|lawsuit/i);
assert.match(blank, /^Dear owner,/);
assert.match(blank, /Our records show unpaid assessments\./);
assert.match(blank, /Please pay by December 31, 2026, or write to us by then/);

const full = boardDuesNoticeLetter({ owner: 'Mr. Lee', unit: 'Unit 5', amount: '1800', period: 'the last twelve months', howToPay: 'by check to the HOA office or through the portal', hoaName: 'Oak HOA', name: 'Ana Ruiz', role: 'Treasurer', contact: 'treasurer@oak.org', today: '2026-12-17' });
assert.match(full, /^Dear Mr\. Lee,/);
assert.match(full, /from the board of Oak HOA\. Our records show \$1,800 in unpaid assessments for the last twelve months\./);
assert.match(full, /Please pay by December 31, 2026: by check to the HOA office or through the portal, or write to us/);
assert.match(full, /You can reach us at treasurer@oak\.org\./);
assert.match(full, /\n\nAna Ruiz, Treasurer$/);
assert.doesNotMatch(full, /\.\./);
assert.match(boardDuesNoticeLetter({ unit: 'Unit 5', today: '2026-12-17' }), /^To the owner of Unit 5,/);
assert.match(boardDuesNoticeLetter({ owner: 'the Changs', amount: '$180 each', period: 'October and November', today: '2026-12-21' }), /^To the Changs,[\s\S]*unpaid assessments for October and November: \$180 each\./);

// 第二封：提醒过了没人理（2026-12-23，14shrmz）
const { secondDuesNotice, lenderNotice, reminderIgnored } = await import('./board-dues-notice.mjs');
const { DUES_RULES, duesNotes, duesRule } = await import('./dues-notice-rules.mjs');
const { JURISDICTIONS } = await import('./law-sweeps.mjs');
const ma = { state: 'Massachusetts', kind: 'condo', late60: true, owner: 'Carla Poe', unit: 'Unit 2', amount: '6806.48', made: 'Her share of the roof replacement\nTwo months of common expenses', approved: 'by written consent of two of three owners', plan: 'twelve monthly payments', contact: 'trustees@oak.org', name: 'Lee Roe', role: 'Trustee', today: '2026-12-23' };
const m2 = secondDuesNotice(ma);
assert.match(m2, /^Sent by certified mail and first-class mail\n[\s\S]*\$6,806\.48 unpaid:\n- Her share[\s\S]*by January 22, 2027:\n1\. Pay[\s\S]*We offer this one: twelve monthly payments[\s\S]*at least sixty days\.\nThis notice is given under M\.G\.L\. c\. 183A, §6\(c\)\./);
assert.match(lenderNotice(ma), /first mortgage[\s\S]*The amount unpaid is \$6,806\.48:/);
// 没满 60 天：不写那句、不引那条、不通知贷款方
assert.doesNotMatch(secondDuesNotice({ ...ma, late60: false }), /sixty|§6\(c\)|This notice is given under/);
assert.equal(lenderNotice({ ...ma, late60: false }), '');
// 独栋小区不套公寓法；别的州不主动告诉贷款方
assert.doesNotMatch(secondDuesNotice({ ...ma, kind: 'hoa' }), /183A|Sent by/);
assert.equal(lenderNotice({ ...ma, state: 'Texas', kind: 'hoa' }), '');
assert.match(secondDuesNotice({ ...ma, state: 'Texas', kind: 'hoa' }), /by February 6, 2027:[\s\S]*until February 6, 2027 to cure/);
assert.match(secondDuesNotice({ ...ma, state: 'Arizona', kind: 'hoa' }), /YOUR ACCOUNT IS DELINQUENT\. IF YOU DO NOT[\s\S]*§33-1807\(L\)/);
assert.match(duesNotes('California', 'hoa')[0], /separate notice in its own form/);
assert.deepEqual(duesNotes('Ohio', 'hoa'), []);
for (const s of Object.keys(DUES_RULES)) assert.ok(JURISDICTIONS.includes(s), s);
for (const s of ['', ...JURISDICTIONS]) for (const kind of ['hoa', 'condo']) for (const p of [{}, ma]) {
  const l = secondDuesNotice({ ...p, state: s, kind, today: '2026-12-23' });
  assert.doesNotMatch(l + lenderNotice({ ...p, state: s, kind, today: '2026-12-23' }) + duesNotes(s, kind).join(' '), /undefined|null|\[|\.\.| {2}|\n\n\n|FretGone|—|\d{4}-\d\d-\d\d/, `${s} ${kind}`);
  assert.equal(/§|R\.S\. 9/.test(l), Boolean(duesRule(s, kind)?.says('x').length && (p.late60 || !duesRule(s, kind).lender)), `${s} ${kind}`);
}
assert.equal(reminderIgnored("We offered installments and she doesn't answer anything"), true);
assert.equal(reminderIgnored("We've made it clear that we're willing to break it up into smaller payments, but she hasn't responded to any communications"), true);
assert.equal(reminderIgnored('An owner is two months behind. How do I ask nicely?'), false);
// 谈成分期：每期加起来一分不差，月底日期不跳月
const { paymentAgreement, planSchedule } = await import('./board-dues-notice.mjs');
const rows = planSchedule('$6,806.48', '12', 'January 31, 2027');
assert.equal(rows.length, 12);
assert.equal(rows[0], 'January 31, 2027: $567.28');
assert.equal(rows[1], 'February 28, 2027: $567.20');
assert.equal(rows[2], 'March 31, 2027: $567.20');
assert.equal(Math.round(rows.reduce((n, r) => n + Number(r.split('$')[1]) * 100, 0)), 680648);
assert.match(secondDuesNotice({ amount: '6806.5' }), /\$6,806\.50 unpaid/);
assert.deepEqual(planSchedule('about 6k', '12', ''), []);
assert.equal(planSchedule('100', '2', 'next month')[1], 'payment 2: $50.00');
assert.match(paymentAgreement({ ...ma, payments: '12', firstDay: '2027-02-01' }), /The amount owed is \$6,806\.48: Her share[\s\S]*- January 1, 2028: \$567\.20\n3\./);
for (const q of [{}, { payments: '6' }, { amount: '180 a month', firstDay: 'soon' }]) assert.doesNotMatch(paymentAgreement(q), /undefined|NaN|Invalid|\[|\.\.|§|FretGone/);
console.log('board-dues-notice tests passed');

// 2026-12-23，12hsqcd：第二封过了日子，交给催收公司或律师
{
  const { collectorMotion, collectorQuestions, secondDuesNotice: two } = await import('./board-dues-notice.mjs');
  const { COLLECTION_COSTS, costNote } = await import('./collection-costs.mjs');
  const { default: sweep } = await import('./law-sweeps/collection-costs.mjs');
  const wa = { state: 'Washington', kind: 'condo', unit: 'Unit 7', amount: '2400', homes: '12', hoaName: 'Fir Court', name: 'Ann Lee', role: 'President', today: '2026-12-23' };
  const m = collectorMotion(wa);
  assert.match(m, /unpaid account of Unit 7[\s\S]*\$2,400[\s\S]*RCW 64\.34\.364\(14\)[^\n]*not only attorney fees[\s\S]*Only a new vote of the board allows a lawsuit/);
  const q = collectorQuestions(wa);
  assert.match(q, /Fir Court, 12 homes in Washington[\s\S]*licensed to collect debts in Washington/);
  assert.doesNotMatch(q, /Unit 7|2,400/, '还没选定，不把哪一户欠钱告诉外人');
  assert.match(two(wa), /Under RCW 64\.34\.364\(14\)[^\n]*can be added to what you owe/);
  assert.match(two({ ...wa, state: 'North Carolina' }), /added only if our declaration expressly allows it/);
  assert.match(two({ ...wa, state: 'Iowa' }), /where the documents or the law allow it/);
  assert.match(collectorQuestions({ ...wa, state: 'Texas', kind: 'hoa' }), /contingent on what you recover/);
  assert.match(costNote('Iowa'), /not found a statute in Iowa/);
  for (const s of ['', ...Object.keys(COLLECTION_COSTS)]) for (const kind of ['hoa', 'condo']) for (const f of [collectorMotion, collectorQuestions]) assert.doesNotMatch(f({ state: s, kind }), /undefined|\[|\.\.|\n\n\n|FretGone/, s);
  for (const s of Object.keys(COLLECTION_COSTS)) assert.ok(/** @type {any} */ (sweep.where)[s].quote, `${s} 没有原句`);
}
