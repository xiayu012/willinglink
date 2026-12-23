import assert from 'node:assert/strict';
import { changeRequestLetter } from './change-request.mjs';
import { askNeighborNote, keepsAidDownstairs, neighborNeeds } from './shared-spot.mjs';

const today = '2026-12-23';
const a = { change: 'service', disability: true, details: 'keep her wheelchair in the empty alcove next to the stairs', hoaName: 'Elm Court', name: 'Ruth Kim', home: 'Unit 2B', today };
const own = changeRequestLetter({ ...a, person: 'my mother' });
assert.match(own, /my mother needs because of a disability \(Unit 2B\)\./);
assert.match(own, /question 17/);
assert.match(own, /ask the fire department to look at the spot[\s\S]*marked with the unit number[\s\S]*no one moves it/);
assert.doesNotMatch(own, /health care provider|question 12|my neighbor/);
// 替邻居写
const helped = changeRequestLetter({ ...a, person: "my neighbor's mother", forNeighbor: true, theirHome: 'Unit 2A' });
assert.match(helped, /my neighbor's mother needs because of a disability \(Unit 2A\)\.\nI am writing for my neighbor, with their permission\.\nWhat is needed: /);
assert.match(helped, /same joint statement \(question 12\)/);
assert.match(helped, /a fair housing complaint may be filed[\s\S]*or for helping someone use them \(§3617\)/);
assert.match(changeRequestLetter({ ...a, forNeighbor: true }), /disability of my neighbor\./);
// 不是放在公用地方的东西：照旧
const bins = changeRequestLetter({ change: 'service', disability: true, details: 'have my bins brought in', today });
assert.match(bins, /letter from my health care provider/);
assert.doesNotMatch(bins, /fire department|question 17/);
assert.equal(keepsAidDownstairs('a wheelchair ramp at my front door'), false);

const note = askNeighborNote({ details: a.details, name: 'Sam', home: 'Unit 1C' });
assert.match(note, /permission to keep the wheelchair/);
assert.match(note, /1\. Yes, please send it for me\./);
assert.doesNotMatch(`${note}${own}${helped}`, /\[|\.\.|undefined/);

assert.equal(neighborNeeds('I have a neighbor who lives with her mother. She brings a wheelchair up the stairs. It is out of the way of everyone.'), true);
assert.equal(neighborNeeds('My neighbor complains that my wheelchair is in the hall'), false);
assert.equal(neighborNeeds("My neighbor's wheelchair is blocking the hallway"), false);
assert.equal(neighborNeeds('My mother uses a wheelchair and our neighbor complains'), false);
console.log('shared-spot tests passed');
