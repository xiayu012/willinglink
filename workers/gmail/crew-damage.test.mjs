import assert from 'node:assert/strict';
import { crewDamageJointItems, crewDamageToBoard, crewDamageToContractor } from './crew-damage.mjs';

for (const f of [crewDamageToBoard, crewDamageToContractor]) {
  const l = f({});
  assert.doesNotMatch(l, /\[|undefined|FretGone|§|\n\n\n|\.\./i, f.name);
  assert.doesNotMatch(l, /evidence behind what the contractor says|I was told above|make it safe with/, '没说过的不替业主说');
}
const post = { doing: 'weed-whacking', where: 'Outside the patio enclosure', when: 'July 17', damage: 'A lower glass pane shattered and is still in place.', seen: 'The pane broke minutes after the crew passed', kept: 'A small rock and photos', told: 'The maintenance man said the association knew it was not our fault and would fix it.', denial: 'The damage came from inside, and its window contractor found no rock.', unsafe: true, owner: 'My mother, Rosa', others: 'two cars on our street', hoaName: 'Alder Court', name: 'Dana', home: 'Unit 104', today: '2026-12-23' };
const board = crewDamageToBoard(post);
assert.match(board, /I am writing for my mother, Rosa, whose home was damaged\.\nA crew working for the association was weed-whacking/);
assert.match(board, /outside the patio enclosure on July 17\. The damage: a lower glass pane/);
assert.match(board, /1\. By December 25, 2026, make it safe[\s\S]*2\. By January 2, 2027[\s\S]*certificate of insurance[\s\S]*report, the photos[\s\S]*look at it together[\s\S]*two different questions[\s\S]*others too: two cars[\s\S]*small claims/);
assert.doesNotMatch(board, /stop work|permission|written authority/i, '没人反对割草，不要求停工');
const crew = crewDamageToContractor({ ...post, crew: 'Greenway Lawn' });
assert.match(crew, /^To Greenway Lawn\n\nYour crew was [\s\S]*for Alder Court\.[\s\S]*liability insurer[\s\S]*name and company of the person who looked/);
assert.doesNotMatch(crew, /maintenance man|two cars/, '协会说过的话和邻居的事不转给承包商');
assert.equal(crewDamageJointItems(post).length, 4);
assert.deepEqual(crewDamageJointItems({}), []);
