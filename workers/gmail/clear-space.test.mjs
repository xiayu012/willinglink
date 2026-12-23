import assert from 'node:assert/strict';
import { clearSpaceLandlordLetter, clearSpaceLetter, healing, mustClearSpace } from './clear-space.mjs';
import { entryNoticeLetter } from './entry-notice.mjs';

const said = "The HOA is updating the sprinkler system and says about 50 of us have to empty our lockers. I can't use one arm until it heals. My lease says I must give access.";
assert(mustClearSpace(said) && healing(said));
assert(!mustClearSpace('I got a violation: clear out your garage, too much clutter, or be fined. No repair.'));
assert(!mustClearSpace('A contractor will enter my unit 4B to inspect the electrical panel.'));
assert(!healing('I am disabled and use a wheelchair.') && !healing('My disability is permanent. I had surgery.'));
assert(healing('One arm is temporarily disabled until it heals.'));

const a = { where: 'my storage locker in the garage', purpose: 'updating the sprinkler system', help: 'I cannot use one arm until it heals', hoaName: 'Oak Hollow', name: 'Ana', home: 'Unit 4B', today: '2026-12-23' };
const full = entryNoticeLetter({ kind: 'clear', ...a });
assert.equal(full, clearSpaceLetter(a));
assert.match(full, /I want the work done, and I will make the space available\./);
assert.match(full, /by December 30, 2026:\n1\. Ask the contractor what really has to be clear/);
assert.match(full, /5\. Tell me who will move my things[\s\S]*7\. Tell us who answers/);
assert.match(full, /Ana\nUnit 4B$/);
const bare = clearSpaceLetter({ today: '2026-12-23' });
assert(!/cannot move|who will move/.test(bare) && /my storage space\./.test(bare));
const landlord = clearSpaceLandlordLetter(a);
assert.match(landlord, /I will give the access the lease asks for\./);
for (const x of [full, bare, landlord]) assert(!/§|HUD|Fair Housing|disab|FretGone|undefined|\[|\.\./i.test(x), x);
console.log('clear-space tests passed');
