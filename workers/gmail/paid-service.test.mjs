import assert from 'node:assert/strict';
import { paidServiceJointItems, paidServiceLetter, servicePaidNotDone } from './paid-service.mjs';

assert(servicePaidNotDone('Our dues pay for full lawn care, mowing and fertilizing. My lawn is nothing but clover, and the crew stopped.'));
assert(!servicePaidNotDone('I was fined because I have not mowed my lawn.'));
assert(!servicePaidNotDone('The landscapers broke my window and the HOA will not pay for it.'));
assert(!servicePaidNotDone('Water leaks through the roof. My dues pay for repairs and nobody has come.'));

const a = { service: 'full lawn care, including fertilizing', seen: 'my lawn has been clover all season', since: '5 weeks ago', history: 'The manager asked for pictures\nA board member said it was taken care of', stopped: 'a neighbor told the crew to stop the fertilizer because of an allergy', health: true, promised: 'a letter to the affected owners with a plan', share: '23 percent of our dues', name: 'Ana', today: '2026-12-23' };
const full = paidServiceLetter(a);
assert.match(full, /Our dues pay for full lawn care, including fertilizing \(23 percent of our dues\), and it is not being done/);
assert.match(full, /I first reported it 5 weeks ago\./);
assert.match(full, /3\. Who may tell the contractor[\s\S]*4\. A separate arrangement[\s\S]*7\. The answer that was promised/);
assert.match(full, /by January 6, 2027:/);
const bare = paidServiceLetter({ service: 'snow removal' });
assert(!/health|promised|Why it stopped|Since then/.test(bare) && /4\. Who will check/.test(bare));
for (const x of [full, bare]) assert(!/§|breach|doctor|repair|undefined|\[|\.\./i.test(x), x);
assert.equal(paidServiceJointItems(a).length, 5);
assert.deepEqual(paidServiceJointItems({}), []);
console.log('paid-service tests passed');
