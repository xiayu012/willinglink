import assert from 'node:assert/strict';
import { ideaJointItems, ideaLetter, ideaNotice, isGate, oneOwnersIdea } from './owner-idea.mjs';
import { spendingLetter } from './spending-notice.mjs';

for (const x of ['a gated community', 'a gate at the driveway', 'install a security gate', 'a new entrance gate']) assert.ok(isGate(x), x);
for (const x of ['a marble sign by the pool', 'repair the broken gate at the entrance', 'new roof', 'a delegate meeting']) assert.ok(!isGate(x), x);

const a = { expense: 'a gate at the driveway', claim: 'It will add $30,000 to each home', cost: 'At least $300,000', problem: 'packages taken', shared: 'three apartment buildings', today: '2026-12-23' };
const l = ideaLetter(a);
assert.match(l, /shared with three apartment buildings/);
assert.match(l, /estimate is at least \$300,000\./);
assert.match(l, /independent appraiser/);
assert.match(l, /cheaper steps/);
assert.match(l, /January 6, 2027/);
assert.doesNotMatch(l, /The board is planning|undefined|\.\./);
assert.match(ideaNotice(a).body, /for and against are equally welcome/);
assert.equal(ideaNotice({}), null);
assert.equal(ideaJointItems(a).length, 4);
// 不是大门的，不问车道和消防
const b = { expense: 'a second swimming pool' };
assert.doesNotMatch(ideaLetter(b) + ideaNotice(b).body + ideaJointItems(b).join(), /gate|fire department|driveway/);
// 董事会自己在计划装门：原来的信多一条
assert.match(spendingLetter({ expense: 'a security gate, $40,000' }), /fire department/);
assert.doesNotMatch(spendingLetter({ expense: 'a marble sign, $10,000' }), /fire department/);

assert.ok(oneOwnersIdea('An HOA member who moved here has had it. He is now saying he wants us to become a "gated" community'));
assert.ok(!oneOwnersIdea('The board wants to install a security gate and one owner wants to add lights'));
assert.ok(!oneOwnersIdea('Our board is about to spend $10,000 on a sign'));
console.log('owner idea tests passed');
