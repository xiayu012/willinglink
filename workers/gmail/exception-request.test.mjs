import assert from 'node:assert/strict';
import { exceptionRequestLetter } from './exception-request.mjs';

const blank = exceptionRequestLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors\n\nI am asking the board for an exception for my situation\./);
assert.match(blank, /decision in writing by 2027-01-01\./);
assert.doesNotMatch(blank, /What I am asking for|Why:|in return|until |please hold/);

const full = exceptionRequestLetter({ kind: 'plan', what: 'to pay the $20,000 roof assessment in 24 monthly payments', why: 'I am on a fixed income', offer: 'automatic payments on the 1st of each month', until: 'December 2028.', hold: true, hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /^To the Board of Directors, Oak HOA\n\nI am asking the board for a payment plan\./);
assert.match(full, /What I am asking for: to pay the \$20,000 roof assessment in 24 monthly payments\.\nWhy: I am on a fixed income\.\nWhat I will do in return: automatic payments on the 1st of each month\.\nI am asking for this until December 2028\./);
assert.match(full, /please hold any fine, late fee or further action/);
assert.match(full, /\n\nAna\n12 Elm St$/);
assert.match(exceptionRequestLetter({ kind: 'earlier' }), /confirm, in writing, an approval I was given earlier/);
assert.match(exceptionRequestLetter({ kind: 'variance' }), /\(a variance\)/);
const txp = exceptionRequestLetter({ kind: 'plan', state: 'Texas', today: '2026-12-18' });
assert.match(txp, /more than 14 lots governed by Texas Property Code chapter 209, §209\.0062\(a\)/);
assert.doesNotMatch(exceptionRequestLetter({ kind: 'variance', state: 'Texas' }), /§/);
assert.doesNotMatch(exceptionRequestLetter({ kind: 'plan', state: 'Ohio' }), /§/);
console.log('exception-request tests passed');
