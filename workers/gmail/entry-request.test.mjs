import assert from 'node:assert/strict';
import { entryRequestLetter } from './entry-request.mjs';

const a = entryRequestLetter({ home: 'Unit 211', reason: 'a leak above the ceiling.', affects: 'five neighboring units have pests', times: 'May 3 at 10am or May 5 at 2pm', today: '2026-12-19' });
assert.match(a, /To the owner of Unit 211[\s\S]*Reason: a leak above the ceiling\.\nThis affects more[\s\S]*December 26, 2026[\s\S]*Choose a time: May 3[\s\S]*asking a court for an order/);
assert.doesNotMatch(a, /§|undefined|\[|\.\./);
assert.doesNotMatch(entryRequestLetter({}), /undefined|\[|Reason:/);
console.log('entry request tests passed');
