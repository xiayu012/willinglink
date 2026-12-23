import assert from 'node:assert/strict';
import { outsidersUse, poolKeysJointItems, poolKeysLetter, returnKeyNote } from './pool-keys.mjs';

assert(outsidersUse('A family that moved away kept their pool key. Other families who don’t pay use it too.'));
assert(!outsidersUse('The HOA says I owe dues and my fob was deactivated, so I cannot use the pool. I do not pay late.'));
assert(!outsidersUse('The pool has been closed all summer and I am not paying for it.'));

const a = { place: 'the pool', keeper: 'East', left: 'a family sold its house, kept the key and was swimming here this week', quote: '$5,600 to rekey the gate', yearly: '$250 a year for someone to lock and unlock it', idea: 'fobs', meeting: 'Wednesday', shared: true, role: 'director', hoaName: 'West', name: 'Ana', today: '2026-12-23' };
const full = poolKeysLetter(a);
assert.match(full, /^To the board that runs the pool, East\n\nI am writing as the director of West\. People who do not pay/);
assert.match(full, /the figure I was given: \$5,600 to rekey the gate/);
assert.match(full, /Please, at the meeting on Wednesday:/);
assert.match(full, /3\. Send both associations the agreement[\s\S]*4\. Ask the insurer/);
const bare = poolKeysLetter({});
assert(!/both associations|figure I was given|What I would choose/.test(bare) && /at your next meeting:/.test(bare));
const note = returnKeyNote(a);
assert.match(note, /return it by January 2, 2027/);
for (const x of [full, bare, note]) assert(!/§|trespass|police|FretGone|undefined|\[|\.\.|,,/i.test(x), x);
assert.equal(poolKeysJointItems({ shared: true }).length, 4);
console.log('pool-keys tests passed');
