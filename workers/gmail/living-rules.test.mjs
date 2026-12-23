import assert from 'node:assert/strict';
import { homeBusinessLetter, newOwnerLetter, sharedBillLetter, shortTermRentalLetter } from './living-rules.mjs';

for (const blank of [shortTermRentalLetter({ today: '2026-12-18' }), sharedBillLetter({ today: '2026-12-18' }), homeBusinessLetter({ today: '2026-12-18' }), newOwnerLetter({ today: '2026-12-18' })]) {
  assert.doesNotMatch(blank, /\[|\.\.|§/);
  assert.match(blank, /^To the Board of Directors and the manager\n\nI am /);
  assert.match(blank, /by 2027-01-01:/);
}
const h = shortTermRentalLetter({ side: 'host', details: 'I have hosted guests for stays of a week since 2022', acquired: 'May 2, 2021', today: '2026-12-18' });
assert.match(h, /renting my home for short stays\.\nI have hosted guests[^\n]*2022\.\nI acquired title on May 2, 2021\./);
assert.match(h, /2\. Whether the rule applies to owners who bought before it was adopted/);
assert.match(h, /please do not fine me/);
const n = shortTermRentalLetter({ side: 'neighbor', acquired: 'x', today: '2026-12-18' });
assert.match(n, /a home in the community that is being rented for short stays[\s\S]*2\. What the association has done about this home so far/);
assert.doesNotMatch(n, /acquired title|do not fine me/);
const b = sharedBillLetter({ kind: 'cable', amount: '$94 a month', issue: 'I do not use the service', today: '2026-12-18' });
assert.match(b, /about the bulk cable or internet charge billed to my home, \$94 a month\.\nI do not use the service\./);
assert.match(b, /3\. Whether a home can opt out/);
const w = homeBusinessLetter({ activity: 'the in-home daycare I run', told: 'the manager says it is a nuisance', offer: 'drop-off only between 7 and 8 am', today: '2026-12-18' });
assert.match(w, /objection to the in-home daycare I run\.\nWhat I was told: the manager says it is a nuisance\./);
assert.match(w, /What I propose: drop-off only between 7 and 8 am\./);
const o = newOwnerLetter({ closing: 'December 1, 2026', needs: 'a second gate remote', home: '12 Elm St', name: 'Ana', today: '2026-12-18' });
assert.match(o, /I am the new owner of 12 Elm St\. I closed on December 1, 2026\. Please update/);
assert.match(o, /I also need: a second gate remote\./);
assert.match(o, /\n\nAna\n12 Elm St$/);
// 2026-12-23：聊天交来一整段话，不印“objection to My kayak…”
assert.match(homeBusinessLetter({ activity: 'My kayak rental run from my garage, by appointment. Customers stop for a few minutes.' }), /objection to my kayak rental run from my garage, by appointment\.\nCustomers stop for a few minutes\.\n/);
assert.match(homeBusinessLetter({ activity: 'I rent kayaks from my garage' }), /objection to work I do from my home\.\nI rent kayaks from my garage\.\n/);
console.log('living-rules tests passed');
