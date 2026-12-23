import assert from 'node:assert/strict';
import { drainageLetter, encroachmentLetter, parkingSpaceLetter } from './property-line.mjs';

for (const blank of [encroachmentLetter({ today: '2026-12-18' }), parkingSpaceLetter({ today: '2026-12-18' }), drainageLetter({ today: '2026-12-18' })]) {
  assert.doesNotMatch(blank, /\[|\.\.|§/);
  assert.match(blank, /^To the Board of Directors and the manager\n\nI am writing/);
  assert.match(blank, /by 2027-01-01:/);
}
const e = encroachmentLetter({ on: 'mine', what: 'a shed about two feet over the line', who: 'the owner of 14 Elm', proof: 'my 2021 survey', hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(e, /extend onto my property, placed by the owner of 14 Elm\.\nWhat it is: a shed about two feet over the line\.\nWhat I am relying on: my 2021 survey\./);
assert.doesNotMatch(e, /4\. |common property/);
assert.match(encroachmentLetter({ on: 'common' }), /onto the common area\.[\s\S]*whether this is on common property[\s\S]*4\. Tell me whether the owner has been given any right/);
const s = parkingSpaceLetter({ problem: 'reassigned', space: '27', basis: 'It is listed in my deed', today: '2026-12-18' });
assert.match(s, /reassigned or taken away parking space 27\.\nHow the space is mine: It is listed in my deed\./);
assert.match(s, /2\. Send me the provision and the board decision[\s\S]*3\. Leave the space as it was/);
assert.match(parkingSpaceLetter({ problem: 'taken' }), /another vehicle keeps parking in my parking space[\s\S]*2\. Mark the space/);
const d = drainageLetter({ from: 'neighbor', what: 'runoff from their new patio floods my side yard', since: 'October', damage: 'my fence posts are rotting', today: '2026-12-18' });
assert.match(d, /water from a neighboring lot is running onto my property, since October\.\nWhat happens: runoff[^\n]*\.\nDamage so far: my fence posts are rotting\./);
assert.match(d, /whether the association will require the owner to correct it/);
console.log('property-line tests passed');

{
  const w = drainageLetter({ what: 'x', since: 'For three years', passedTo: 'the city and the builder', today: '2026-12-19' });
  assert.match(w, /my property, for three years\./);
  assert.match(w, /5\. I have been sent from one party to another/);
  assert.match(drainageLetter({ since: '3 years' }), /, for 3 years\./);
  assert.match(drainageLetter({ since: 'October' }), /, since October\./);
}

{
  const { drainageLetter } = await import('./property-line.mjs');
  assert.match(drainageLetter({ what: 'The sprinklers run for hours next to my end wall' }), /5\. If the association believes the irrigation is not the cause, turn it off in that area for 14 days/);
  assert.doesNotMatch(drainageLetter({ what: 'Rain runs down the slope' }), /irrigation is not the cause/);
}

// 协会的牌子立在业主地上（2026-12-23 读帖 10vqgx4）
{
  const ask = encroachmentLetter({ on: 'ours', what: 'Slow Down road sign', who: 'the owner of 14 Elm', hoaName: 'Oak Hollow HOA', name: 'Ana Reyes', today: '2026-12-23' });
  assert.match(ask, /^To the owner of 14 Elm/);
  assert.match(ask, /placed a Slow Down road sign that appears/);
  assert.match(ask, /If we do not hear from you, we will move it/);
  assert.match(ask, /I can end this permission at any time/);
  assert.doesNotMatch(ask, /undefined|dog|§|FretGone/);
  const mine = encroachmentLetter({ on: 'byHoa', what: 'A light pole', name: 'Bo Lee', today: '2026-12-23' });
  assert.match(mine, /has placed a light pole on my property/);
  assert.match(mine, /recorded easement, plat or right-of-way/);
  assert.match(mine, /January 6, 2027/);
  assert.doesNotMatch(mine, /undefined|§/);
}
