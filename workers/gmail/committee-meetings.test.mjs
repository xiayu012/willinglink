import assert from 'node:assert/strict';
import { committeeMeetingNotice, committeeProcedure } from './committee-meetings.mjs';

const n = committeeMeetingNotice({ when: 'the second Tuesday of each month at 6 pm', hoaName: 'Oak Run', name: 'Ana Reyes' });
assert.match(n, /To every owner in Oak Run[\s\S]*second Tuesday[\s\S]*voted on together[\s\S]*For the architectural committee/);
assert.match(committeeProcedure({ state: 'Florida' }), /recorded decision\.[\s\S]*§720\.303\(2\)\(a\)/);
assert.doesNotMatch(committeeProcedure({ state: 'Kansas' }), /§/);
for (const x of [n, committeeMeetingNotice(), committeeProcedure()]) assert.doesNotMatch(x, /undefined|null|\[|\.\.|FretGone/);
console.log('committee-meetings tests passed');
