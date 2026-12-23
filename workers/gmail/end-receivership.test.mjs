import assert from 'node:assert/strict';
import { clerkStatusLetter, receiverLetter, receiverOwnersNotice } from './end-receivership.mjs';

const a = { role: 'director', elected: 'August 2026', since: 'January 2026', own: 'the three landscaping bills from a second company', step: 'the sale of the strip of land by the road', motion: 'motion to intervene', heard: 'October 20, 2026', caseName: 'Docket C-12-26', hoaName: 'Oak Hollow HOA', name: 'Ana Reyes', today: '2026-12-23' };
const r = receiverLetter(a);
assert.match(r, /only the court can end the receivership[\s\S]*by January 6, 2027:/);
assert.match(r, /For the three landscaping bills from a second company: the contract, each invoice/);
assert.match(r, /elected a board in August 2026, who was elected/);
assert.match(r, /being considered: the sale of the strip of land by the road\. Please do not sell land/);
const c = clerkStatusLetter(a);
assert.match(c, /heard my motion to intervene on October 20, 2026/);
assert.match(c, /not adding any argument[\s\S]*every lawyer in the case/);
// 催法官的信里不能夹带对接管人的意见
assert.doesNotMatch(c, /landscaping|sale|accounts/);
assert.match(receiverOwnersNotice(a), /Keep paying your dues as before/);
assert.match(receiverLetter({ role: 'owner' }), /I own a home here/);
for (const x of [r, c, receiverOwnersNotice(a), receiverLetter({}), receiverOwnersNotice({})]) assert.doesNotMatch(x, /undefined|null|\[|\.\.|FretGone|—| {2}/);
console.log('end-receivership tests passed');
