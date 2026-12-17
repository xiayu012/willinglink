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
const tx = managementCompanyLetter({ state: 'Texas', problems: ['maintenance', 'money'], today: '2026-12-16' });
assert.doesNotMatch(tx, /§/);
assert.match(tx, /bank account statements/); // 担心钱时三州都要，但不引条文
assert.match(tx, /list of open maintenance and repair requests/);
const fl = managementCompanyLetter({ state: 'Florida', condo: true, today: '2026-12-16' });
assert.match(fl, /§718\.111\(12\)\(a\)9 and 11/);
assert.match(fl, /within 10 working days/);
assert.match(fl, /Please send me, by 2026-12-30:/);
assert.match(fl, /bank account statements/);
assert.doesNotMatch(managementCompanyLetter({ state: 'Florida', condo: false, today: '2026-12-16' }), /§/);
const il = managementCompanyLetter({ state: 'Illinois', condo: true, today: '2026-12-16' });
assert.match(il, /765 ILCS 605\/19\(a\)\(6\) and \(9\) and \(b\)/);
assert.match(il, /within 10 business days as a denial/);
assert.match(il, /Please send me, by 2026-12-30:/);
assert.doesNotMatch(managementCompanyLetter({ state: 'Illinois', condo: false, today: '2026-12-16' }), /ILCS/);
console.log('management-company tests passed');
