import assert from 'node:assert/strict';
import { feeOnMyAccount, payTerms, payTermsLetter } from './pay-terms.mjs';
import { JURISDICTIONS } from './law-sweeps.mjs';

const post = 'It has always been due on the 30th. They just emailed that the $75 is due the 25th and any payment received after the 25th gets a $15 late fee, no notice of a change.';
assert.equal(payTerms(post), true);
assert.equal(feeOnMyAccount(post), false);
assert.equal(feeOnMyAccount('They charged me a $15 late fee.'), true);
assert.equal(feeOnMyAccount('There is a late fee on my account.'), true);
for (const other of ['The board raised our dues and the new payment is due on the 1st.', 'New rule: no trash cans in view.', 'They changed the pet limit with no notice.']) assert.equal(payTerms(other), false, other);
const l = payTermsLetter({ state: 'North Carolina', rule: 'The due date moved from the 30th to the 25th', facts: 'Our CC&Rs allow a late fee only after 30 days.', hoaName: 'Oak HOA', today: '2026-12-23' });
assert.match(l, /by January 6, 2027:/);
assert.match(l, /47F-3-102\(11\)/);
assert.match(l, /every home one corrected notice/);
assert.doesNotMatch(l, /vote|ballot|my account|illegal/);
// 明尼苏达那一条 2027 年才生效，之前不引。
assert.doesNotMatch(payTermsLetter({ state: 'Minnesota', today: '2026-12-23' }), /515B/);
for (const state of ['', ...JURISDICTIONS]) for (const condo of [true, false]) assert.doesNotMatch(payTermsLetter({ state, condo, today: '2026-12-23' }), /undefined|null|\[|\.\.| {2}|\n\n\n|FretGone/, state);
console.log('pay-terms ok');
