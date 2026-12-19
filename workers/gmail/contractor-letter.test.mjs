import assert from 'node:assert/strict';
import { CONTRACTOR_SITUATIONS, contractorLetter } from './contractor-letter.mjs';

for (const k of ['', ...Object.keys(CONTRACTOR_SITUATIONS)]) assert.doesNotMatch(contractorLetter({ situations: [k] }), /\[|undefined|FretGone|\n\n\n/i, k);
assert.match(contractorLetter({ situations: ['noise'] }), /don't start before 7 a\.m\., and post/);
const both = contractorLetter({ situations: ['noise', 'access'], what: 'Your crew arrives at 6 a.m. and blocked my driveway twice', hours: '8 a.m. to 5 p.m.' });
assert.match(both, /blocked my driveway twice\.\n\nPlease keep the way to my home open[\s\S]*only during these hours: 8 a\.m\. to 5 p\.m\., and post/);
console.log('contractor letter tests passed');
