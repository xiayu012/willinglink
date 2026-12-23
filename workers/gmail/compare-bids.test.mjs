import assert from 'node:assert/strict';
import { boardBidNote, sameQuestionsLetter } from './compare-bids.mjs';

const a = { work: 'the modernization of our only elevator', items: 'the door assembly, a cab fan, new hydraulic oil, and the electrical backup items', outage: 'residents of a four-story building will have no elevator', bidders: 'Ace Lift, Borden Elevator and Cobalt Elevator', review: 'the $600 consultant review', hoaName: 'Pine Court', name: 'Jo Lind', role: 'President', today: '2026-12-23' };
const l = sameQuestionsLetter(a);
assert.match(l, /The board of Pine Court is choosing a contractor for the modernization of our only elevator\./);
assert.match(l, /by January 6, 2027, using the same numbers:\n1\. Your total price/);
assert.match(l, /\n2\. For each of these[^\n]*cab fan[^\n]*\n3\. Anything else the code/);
assert.match(l, /no elevator: how long will that last/);
assert.match(l, /Jo Lind, President\nPine Court$/);
// 不告诉投标人别家是谁，也不提顾问
assert.doesNotMatch(l, /Ace|Borden|Cobalt|consultant|FretGone/);
const n = boardBidNote(a);
assert.match(n, /same day \(Ace Lift, Borden Elevator and Cobalt Elevator\), with answers due January 6, 2027\./);
assert.match(n, /On the \$600 consultant review: let us decide after/);
for (const x of [sameQuestionsLetter({}), boardBidNote({}), l, n]) assert.doesNotMatch(x, /undefined|\.\.|\[|§|\n\n\n/);
console.log('compare-bids tests passed');
