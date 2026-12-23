import assert from 'node:assert/strict';
import { managementCompanyLetter } from './management-company.mjs';

const blank = managementCompanyLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.match(blank, /^To the Board of Directors\n\nI am writing about the management company\.\n/);
assert.match(blank, /Please send me, by 2026-12-30:/);
assert.match(blank, /1\. A copy of the management agreement with the management company/);
assert.match(blank, /on the agenda of the next board meeting, and tell me the date\./);
assert.doesNotMatch(blank, /§|bank account statements|disclosure/);

const ca = managementCompanyLetter({ problems: ['silent', 'fees', 'money', 'replace'], company: 'Acme Property Mgmt', renewal: 'June 30', state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-16' });
assert.match(ca, /I am writing about Acme Property Mgmt\. Owners do not get answers, and extra fees are being charged, and I do not know how the money is handled\./);
assert.match(ca, /§5200\(a\)\(4\), \(a\)\(10\) and \(b\)/);
assert.match(ca, /§5375/);
assert.match(ca, /bank account statements, check register and credit card statements/);
assert.match(ca, /The written disclosure that Acme Property Mgmt gave the board/);
assert.match(ca, /I understand that is June 30/);
assert.match(ca, /whether to renew or replace it/);
assert.match(ca, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(ca, /\.\./);
const tx = managementCompanyLetter({ state: 'Ohio', problems: ['maintenance', 'money'], today: '2026-12-16' });
assert.doesNotMatch(tx, /§/);
assert.match(tx, /bank account statements/); // 担心钱时三州都要，但不引条文
assert.match(tx, /list of open maintenance and repair requests/);
const fl = managementCompanyLetter({ state: 'Florida', condo: true, today: '2026-12-16' });
assert.match(fl, /§718\.111\(12\)\(a\)9 and 11/);
assert.match(fl, /within 10 working days/);
assert.match(fl, /Please send me, by 2026-12-30:/);
assert.match(fl, /bank account statements/);
const flh = managementCompanyLetter({ state: 'Florida', condo: false, today: '2026-12-16' });
assert.match(flh, /Fla\. Stat\. §720\.303\(5\)/);
assert.doesNotMatch(flh, /718\.111/);
assert.match(flh, /Please send me, by 2026-12-30:/);
const il = managementCompanyLetter({ state: 'Illinois', condo: true, today: '2026-12-16' });
assert.match(il, /765 ILCS 605\/19\(a\)\(6\) and \(9\) and \(b\)/);
assert.match(il, /within 10 business days as a denial/);
assert.match(il, /Please send me, by 2026-12-30:/);
assert.doesNotMatch(managementCompanyLetter({ state: 'Illinois', condo: false, today: '2026-12-16' }), /ILCS/);
const wa = managementCompanyLetter({ state: 'Washington', today: '2026-12-16' });
assert.match(wa, /RCW 64\.90\.495\(1\)\(a\) and \(i\)/);
assert.match(wa, /no later than 21 days/);
assert.match(wa, /Please send me, by 2026-12-26:/);
assert.match(wa, /bank account statements/);
const ma = managementCompanyLetter({ state: 'Massachusetts', condo: true, today: '2026-12-16' });
assert.match(ma, /M\.G\.L\. c\. 183A, §10\(c\)/);
assert.match(ma, /bank statements/);
assert.match(ma, /Please send me, by 2026-12-30:/);
assert.doesNotMatch(managementCompanyLetter({ state: 'Massachusetts', condo: false, today: '2026-12-16' }), /183A/);
const txp = managementCompanyLetter({ state: 'Texas', today: '2026-12-16' });
assert.match(txp, /Texas Property Code §209\.005\(c\), \(e\) and \(f\)/);
assert.match(txp, /10th business day/);
assert.match(txp, /Please send me, by 2026-12-30:/);
assert.match(txp, /bank account statements/);
assert.doesNotMatch(managementCompanyLetter({ state: 'Texas', condo: true, today: '2026-12-16' }), /209\.005/);
assert.match(managementCompanyLetter({ state: 'Florida', problems: ['money'], today: '2026-12-18' }), /720\.303\(5\)\(b\) and \(c\)[\s\S]*\$50 per calendar day for up to 10 days/);
assert.doesNotMatch(managementCompanyLetter({ state: 'Florida', condo: true, problems: ['money'], today: '2026-12-18' }), /720\.303/);
assert.match(managementCompanyLetter({ state: 'Florida', condo: true, problems: ['money'], today: '2026-12-18' }), /718\.111\(12\)\(c\)[\s\S]*\$50 per calendar day for up to 10 days, beginning on the 11th working day/);
{
  const { managementCompanyLetter } = await import('./management-company.mjs');
  assert.match(managementCompanyLetter({}), /collect signatures to put the management agreement/);
}
// 经过和诉求（2026-12-22）：放进开头和要求里，顶掉勾选的套话；没写就和以前一样
const told = managementCompanyLetter({ state: 'Florida', condo: true, problems: ['fees'], story: 'The renewal runs five years and the fee rises 15% a year', asks: 'strike the automatic renewal; remove the indemnity for the manager\'s own negligence.', today: '2026-12-22' });
assert.match(told, /I am writing about the management company\. The renewal runs five years and the fee rises 15% a year\.\n/);
assert.doesNotMatch(told, /extra fees are being charged|I understand that is/);
assert.match(told, /6\. Strike the automatic renewal\.\n7\. Remove the indemnity for the manager's own negligence\.\n/);
{
  const { managementJointItems } = await import('./management-company.mjs');
  assert.match(managementJointItems({ company: 'Bayview', renewal: 'January 31' })[0], /agreement with Bayview ends \(we understand it is January 31\) and the last day/);
  assert.doesNotMatch(managementJointItems({}).join('\n'), /undefined|\(|\.$/m);
}
console.log('management-company tests passed');
