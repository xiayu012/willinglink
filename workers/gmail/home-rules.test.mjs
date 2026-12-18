import assert from 'node:assert/strict';
import { displayLetter, petRuleLetter, treeHazardLetter, vehicleRuleLetter } from './home-rules.mjs';

for (const blank of [petRuleLetter({ today: '2026-12-18' }), displayLetter({ today: '2026-12-18' }), treeHazardLetter({ today: '2026-12-18' })]) {
  assert.doesNotMatch(blank, /\[|\.\.|§/);
  assert.match(blank, /^To the Board of Directors and the manager\n\nI am /);
  assert.match(blank, /by 2027-01-01:/);
}
const p = petRuleLetter({ issue: 'remove', pet: 'Biscuit, a 70 pound Labrador.', since: '2019', offer: 'I will keep him leashed in all common areas', hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(p, /demand that I remove my pet\.\nMy pet: Biscuit, a 70 pound Labrador, living here since 2019\./);
assert.match(p, /2\. The complaint and the evidence/);
assert.match(p, /What I propose: I will keep him leashed in all common areas\./);
assert.match(petRuleLetter({ issue: 'limit' }), /2\. How the rule has been applied to other households/);

const f = displayLetter({ item: 'usflag', where: 'on my front porch', told: 'the manager said flags need approval', today: '2026-12-18' });
assert.match(f, /about the flag of the United States on my front porch\.\nWhat I was told: the manager said flags need approval\./);
assert.match(f, /Pub\. L\. 109-243, 4 U\.S\.C\. §5 note[\s\S]*Section 4 leaves in place any reasonable restriction/);
const h = displayLetter({ item: 'holiday', where: 'my front yard', duration: 'until January 6', today: '2026-12-18' });
assert.match(h, /about holiday decorations at my front yard\.\nI ask to keep it until January 6\./);
assert.doesNotMatch(h, /§|Flag Act/);

const tr = treeHazardLetter({ where: 'common', what: 'a dead oak leaning toward my roof', damage: 'a limb broke my gutter in November', today: '2026-12-18' });
assert.match(tr, /a tree on the common area that I believe is a hazard to my home\.\nWhat I see: a dead oak leaning toward my roof\.\nDamage so far: a limb broke my gutter in November\./);
assert.match(treeHazardLetter({ where: 'neighbor' }), /whether the association will require the owner to deal with it/);
const v = vehicleRuleLetter({ kind: 'work', vehicle: 'a Ford F-250 with my company logo', where: 'in my driveway', why: 'I am on call for my job', offer: 'I will park it behind the side gate', today: '2026-12-18' });
assert.match(v, /objection to my work vehicle, parked in my driveway\.\nThe vehicle: a Ford F-250 with my company logo\.\nWhy I park it here: I am on call for my job\./);
assert.match(v, /2\. How the rule defines this type of vehicle/);
assert.match(v, /What I propose: I will park it behind the side gate\./);
const vb = vehicleRuleLetter({ today: '2026-12-18' });
assert.doesNotMatch(vb, /\[|\.\.|§/);
assert.match(vb, /objection to my vehicle\.\n\nPlease send me, by 2027-01-01:/);
console.log('home-rules tests passed');
