import assert from 'node:assert/strict';
import { collectorLetter, finesOwed, letterText } from './account-dispute.mjs';
import { letterText as fineLetter } from './fine-dispute.mjs';
import { FINE_LIEN_STATES, fineDebt, fineLienLaw, foundLetter, ownReason } from './fine-lien.mjs';
import sweep from './law-sweeps/fine-lien.mjs';

// 1xt8kcc：听证那天在生孩子，罚款滚到 4000 美元，留置、要止赎。
const p = { state: 'Texas', kind: 'hoa', problems: ['collection'], details: '$4,000 in fines and interest over a weed in a sidewalk joint; a lien was filed and the lawyer intends to foreclose. I missed the hearing because I was giving birth.' };
const b = letterText(p), c = collectorLetter(p);
for (const x of [b, c]) { assert.match(x, /each violation notice with its date/); assert.match(x, /§209\.009/); }
assert.match(b, /I was not at the hearing\. Please reopen/);
assert.match(b, /record a release of any lien/);
assert.match(c, /\n4\. [^\n]+\n5\. The papers behind each fine[^\n]+\n6\. A copy of any recorded lien/);
// 只是会费的欠账，一句都不多。
const dues = { ...p, details: 'They say I owe $900 in dues and sent it to a lawyer. That is fine with me if I get a plan. There are no fines.' };
assert.equal(finesOwed(dues), false);
assert.doesNotMatch(letterText(dues) + collectorLetter(dues), /For the fines|behind each fine|209\.009/);
// 只引读过原文的州；公寓和小区分开；佐治亚的新法没到日子不写。
for (const s of FINE_LIEN_STATES) assert.ok(sweep.where[s].quote, s);
assert.equal(fineLienLaw('Texas', true), '');
assert.equal(fineLienLaw('Ohio'), '');
assert.match(fineLienLaw('Florida', true), /718\.303/);
assert.match(fineLienLaw('Florida'), /less than \$1,000/);
assert.equal(fineLienLaw('Georgia', false, '2026-12-31'), '');
assert.match(fineLienLaw('Georgia', false, '2027-01-01'), /44-3-232/);
assert.match(letterText({ ...p, state: 'Ohio' }), /name the provision or law[^\n]*Please do not start a foreclosure/);
// 对出来的不符之处，一条条摆出来。
const f = foundLetter({ found: '- the hearing notice is dated after the hearing.\n2) Two fines are not on the schedule', state: 'Texas', fines: true, name: 'Ana', today: '2026-12-23' });
assert.match(f, /- The hearing notice is dated after the hearing\.\n- Two fines are not on the schedule\.\n/);
assert.match(f, /by January 6, 2027/);
assert.match(f, /I will pay what is properly owed/);
assert.doesNotMatch(foundLetter({ found: 'My June payment is missing', state: 'Texas' }), /fine|209\.009/);
// 自己有事没去，不写成通知来晚了。
assert.equal(ownReason('I was giving birth that day'), true);
assert.equal(ownReason('I was in the hospital and the notice came late'), false);
const g = fineLetter({ state: 'Texas', kind: 'hoa', fines: ['$4,000 for a weed, now a lien'], hearing: 'couldnotgo' });
assert.match(g, /I could not attend the last one\. Send me the notice of it/);
assert.doesNotMatch(g, /did not get the notice in time/);
assert.match(g, /209\.009/);
assert.equal(fineDebt('a $50 fine'), true);
console.log('fine lien ok');
