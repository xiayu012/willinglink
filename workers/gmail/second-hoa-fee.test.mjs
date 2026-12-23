import assert from 'node:assert/strict';
import { closingLetter, secondHoaLetter, yearly } from './second-hoa-fee.mjs';

assert.equal(yearly('$1,200 a month'), 14400);
assert.equal(yearly('$58 monthly'), 696);
assert.equal(yearly('$300/quarter'), 1200);
assert.equal(yearly('$250 annual fee'), 250);
assert.equal(yearly('$1,200'), 0, '看不出周期就不算');

const a = { fee: '$1,200 a month', told: '$100 a month to one association.', closingDate: 'September 12, 2025', how: 'the title company wrote that it forgot to tell us', name: 'Ana Reyes', home: '12 Oak Ln', hoaName: 'Bay Master Association', today: '2026-12-23' };
const l = closingLetter(a);
assert.match(l, /closed on my home at 12 Oak Ln on September 12, 2025\./);
assert.match(l, /\$14,400 a year/);
assert.match(l, /by January 6, 2027/);
assert.match(l, /The title company wrote that it forgot to tell us\./);
assert.doesNotMatch(l, /§|fraud|sue|\.\./i);
assert.match(closingLetter({ ...a, closingDate: 'September 2025' }), /in September 2025\./);
const h = secondHoaLetter(a);
assert.match(h, /I am not refusing to pay/);
assert.match(h, /recorded declaration that makes my home part/);
for (const x of [closingLetter({ fee: '$1,200' }), secondHoaLetter({ fee: '$1,200' })]) assert.doesNotMatch(x, /undefined|\.\.|  |a year/);
console.log('second hoa fee ok');
