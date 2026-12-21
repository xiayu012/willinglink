import assert from 'node:assert/strict';
import { virginiaRecordsLetter } from './virginia-records.mjs';

const base = { records: 'the 2025 budget', purpose: 'to review the dues increase', hoaName: 'Oak Terrace', name: 'Dana Cole', today: '2026-12-21' };
const first = virginiaRecordsLetter({ ...base, stage: 'none', condo: true, runBy: 'company' });
assert.match(first, /§55\.1-1945\(B\)[^\n]*five business days/);
assert.doesNotMatch(first, /§55\.1-1815|attorney fees/);
const second = virginiaRecordsLetter({ ...base, stage: 'ignored', condo: false, runBy: 'board', asked: 'by email on November 20' });
assert.match(second, /§55\.1-1815\(B\)[^\n]*ten business days[^\n]*the side that prevails[^\n]*§55\.1-1828\(A\)/);
assert.doesNotMatch(second, /§55\.1-19/);
const complaint = virginiaRecordsLetter({ ...base, stage: 'again' });
assert.match(complaint, /§54\.1-2354\.4[^\n]*within 30 days/);
assert.match(complaint, /§55\.1-1945\(B\) for condominiums or §55\.1-1815\(B\) for other associations/);
// 他没勾打算怎么做，信里就不替他说要起诉
for (const l of [first, second, complaint]) assert.doesNotMatch(l, /I intend to|undefined|\[/);
console.log('virginia records tests passed');
