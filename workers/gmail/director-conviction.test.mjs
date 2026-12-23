import assert from 'node:assert/strict';
import { CONVICTION_LAW, convictionLaw, convictionSplit, ownRecordLetter, seatQuestionLetter } from './director-conviction.mjs';
import sweep from './law-sweeps/director-conviction.mjs';

// 信里会引的州，正好是读到原句的州
assert.deepEqual(Object.keys(CONVICTION_LAW).sort(), Object.entries(sweep.where).filter(([, w]) => w.has).map(([j]) => j).sort());

const a = { record: 'embezzlement from a union, federal court, 2009', state: 'Texas', hoaName: 'Oak Hollow HOA', name: 'Ana Reyes', today: '2026-12-23' };
const q = seatQuestionLetter(a);
assert.match(q, /What the record shows: embezzlement from a union, federal court, 2009\.\n/);
assert.match(q, /by January 6, 2027[\s\S]*insurance agent confirmed in writing[\s\S]*§209\.00591\(b\)/);
assert.match(seatQuestionLetter({ ...a, seat: 'candidate' }), /a candidate for the board[\s\S]*eligible to run and serve/);
assert.match(seatQuestionLetter({ ...a, money: true }), /now has access to the association's money/);
// 德州公寓、没有这条法的州：不引
assert.equal(convictionLaw('Texas', true), '');
assert.equal(convictionLaw('Nevada'), '');
assert.match(convictionLaw('Florida', true), /718\.112/);
assert.equal(convictionSplit('Florida'), true);
assert.equal(convictionSplit('Washington'), false);
const own = ownRecordLetter({ ...a, state: '', record: 'theft from a charity, 2022' });
assert.match(own, /hear this from me[\s\S]*: theft from a charity, 2022\.[\s\S]*I will not vote on it/);
for (const x of [q, own, seatQuestionLetter({}), ownRecordLetter({})]) assert.doesNotMatch(x, /undefined|null|\[|\.\.|FretGone|—| {2}|blackmail|criminal!/);
console.log('director-conviction tests passed');
