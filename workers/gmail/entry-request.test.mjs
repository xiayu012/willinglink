import assert from 'node:assert/strict';
import { entryRequestLetter } from './entry-request.mjs';

const a = entryRequestLetter({ home: 'Unit 211', reason: 'a leak above the ceiling.', affects: 'five neighboring units have pests', times: 'May 3 at 10am or May 5 at 2pm', today: '2026-12-19' });
assert.match(a, /To the owner of Unit 211[\s\S]*Reason: a leak above the ceiling\.\nThis affects more[\s\S]*December 26, 2026[\s\S]*Choose a time: May 3[\s\S]*asking a court for an order/);
assert.doesNotMatch(a, /§|undefined|\[|\.\./);
assert.doesNotMatch(entryRequestLetter({}), /undefined|\[|Reason:/);
const now = entryRequestLetter({ home: 'Unit 4C', reason: 'water is coming into 3C', urgent: true, today: '2026-12-21' });
assert.match(now, /^To the owner of Unit 4C\n\nURGENT: the association needs access to your home today\.[\s\S]*call or reply today, December 21, 2026:\n1\. Tell us when today[\s\S]*cannot reach you today, the board/);
assert.doesNotMatch(now, /December 28|following week|undefined/);
console.log('entry request tests passed');
