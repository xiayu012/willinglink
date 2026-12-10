import assert from 'node:assert/strict';
import {
  ACCOUNT_STATES, PROBLEMS, accountDisputeReference, accountLaw, accountLawLines, buildAccountDisputeEmail, followUpEmail,
  letterText, parseAccountDisputeBody, parseAccountDisputeSubject, parseAccountReply,
} from './account-dispute.mjs';

assert.equal(ACCOUNT_STATES.length, 51);
for (const s of ACCOUNT_STATES) assert.ok(accountLaw(s), s);
assert.equal(accountLaw('Narnia'), null);
assert.match(accountLaw('Florida', 'condo').order, /718\.116\(3\)/);
assert.match(accountLaw('Florida', 'hoa').order, /720\.3085\(3\)\(b\)/);
assert.equal(accountLawLines('Ohio').length, 0);
assert.equal(accountLawLines("Texas").length, 3);
assert.match(accountLawLines("Florida", "condo")[0], /718\.116/);

const subject = 'HOA account dispute — Tennessee HOA [FG-AC-ab12cd34]';
assert.equal(accountDisputeReference(subject), 'ab12cd34');
assert.deepEqual(parseAccountDisputeSubject(subject), { state: 'Tennessee', kind: 'hoa' });
assert.deepEqual(parseAccountDisputeSubject('HOA account dispute — Florida condo [FG-AC-ab12cd34]'), { state: 'Florida', kind: 'condo' });
assert.equal(parseAccountDisputeSubject('Re: HOA account dispute — Tennessee HOA [FG-AC-ab12cd34]'), null);

const body = [
  'Hello FretGone,', '',
  'What is wrong:',
  `- ${PROBLEMS.misapplied}`,
  `- ${PROBLEMS.fees}`,
  '',
  'Details (amounts and dates): I paid the $2,400 roof assessment on 11/1. It was',
  'credited to monthly dues and I was charged $50 late fees in November and December.',
  'HOA name: Briarwood HOA',
  'Your name: Jordan Lee',
  'Your home (address or unit): 22 Briarwood Ct',
].join('\n');
const p = parseAccountDisputeBody(body);
assert.deepEqual(p.problems, ['misapplied', 'fees']);
assert.match(p.details, /credited to monthly dues and I was charged \$50 late fees in November and December\.$/);
assert.equal(p.hoaName, 'Briarwood HOA');
assert.equal(p.home, '22 Briarwood Ct');

const tn = letterText({ state: 'Tennessee', kind: 'hoa', ...p });
assert.match(tn, /1\. Send me an itemized statement/);
assert.match(tn, /2\. Correct how my payment was applied/);
assert.match(tn, /3\. Reverse the late fees/);
assert.doesNotMatch(tn, /Civil Code|Property Code/);
assert.doesNotMatch(tn, /damage/);

const ca = letterText({ state: 'California', kind: 'hoa', ...p, problems: ['misapplied', 'chargeback', 'plan'] });
assert.match(ca, /§5655\(a\)/);
assert.match(ca, /§5855/);
assert.match(ca, /§5665/);
assert.match(ca, /§5658/);
const tx = letterText({ state: 'Texas', kind: 'hoa', ...p, problems: ['plan'] });
assert.match(tx, /at least three months/);
assert.match(tx, /§209\.0064/);
// 什么都没选也能出一封信
assert.match(letterText({ state: 'Ohio', kind: 'hoa', problems: [], details: '', hoaName: '', name: '', home: '' }), /\[HOA name\]/);

const mail = buildAccountDisputeEmail('ab12cd34', { state: 'Tennessee', kind: 'hoa', ...p });
assert.match(mail.subject, /\[FG-AC-ab12cd34\]$/);
assert.match(mail.body, /Keep paying the amounts you do not dispute/);

const today = '2026-12-10';
assert.deepEqual(parseAccountReply('SENT', today), { kind: 'sent', date: today });
assert.deepEqual(parseAccountReply('sent 12/9', today), { kind: 'sent', date: '2026-12-09' });
assert.deepEqual(parseAccountReply('SENT 2027-01-01', today), { kind: 'bad_date' });
assert.deepEqual(parseAccountReply('Fixed, thanks', today), { kind: 'done' });
assert.equal(parseAccountReply('hello', today), null);

const f = followUpEmail('ab12cd34', { state: 'Texas', kind: 'hoa', hoa_name: 'Briarwood HOA', home: '22 Briarwood Ct', owner_name: 'Jordan Lee', letter_sent_on: '2026-12-10' });
assert.match(f.body, /On 2026-12-10 I disputed charges on my account for 22 Briarwood Ct/);
assert.match(f.body, /45 days/);

console.log('account-dispute tests passed');
