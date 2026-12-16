import assert from 'node:assert/strict';
import { CHANGES, changeRequestLetter } from './change-request.mjs';

const blank = changeRequestLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am asking the board to approve a change to my home\./);
assert.match(blank, /1\. Tell me in writing, by 2026-12-30, whether the board approves\./);
assert.match(blank, /3\. If you disapprove, give me the reasons in writing/);
assert.doesNotMatch(blank, /Fair Housing|Civil Code|disability/);

const full = changeRequestLetter({ change: 'ac', details: 'a ductless mini-split on the back wall', disability: true, interim: 'keep my window unit in my bedroom', state: 'California', hoaName: 'Sea View HOA', name: 'Ana', home: 'Unit 3B', today: '2026-12-16' });
assert.match(full, /approve an air conditioner at Unit 3B\./);
assert.match(full, /What I plan to do: a ductless mini-split on the back wall\./);
assert.match(full, /42 U\.S\.C\. §3604\(f\)\(3\)/);
assert.match(full, /4\. Until you decide, tell me whether I may keep my window unit in my bedroom\./);
assert.match(full, /§4765/);
assert.match(full, /§4760\(a\)\(2\)/);
assert.match(full, /\n\nAna\nUnit 3B$/);

const noCaDisability = changeRequestLetter({ change: 'ac', disability: false, state: 'California', today: '2026-12-16' });
assert.match(noCaDisability, /§4765/);
assert.doesNotMatch(noCaDisability, /§4760|Fair Housing/);
assert.doesNotMatch(changeRequestLetter({ change: 'solar', disability: true, state: 'Texas', today: '2026-12-16' }), /Civil Code/);
for (const k of Object.keys(CHANGES)) assert.doesNotMatch(changeRequestLetter({ change: k, today: '2026-12-16' }), /\.\./);
// 围栏、外观、助理动物
assert.match(changeRequestLetter({ change: 'fence', today: '2026-12-16' }), /approve a fence\./);
assert.match(changeRequestLetter({ change: 'exterior', today: '2026-12-16' }), /approve an exterior change \(paint, windows, doors or landscaping\)\./);
const an = changeRequestLetter({ change: 'animal', state: 'California', today: '2026-12-16' });
assert.match(an, /approve an exception to the pet rules for an assistance animal\./);
assert.match(an, /3604\(f\)\(3\)/); // 助理动物自动带上合理便利
assert.match(an, /§4760\(a\)\(2\)/);
console.log('change-request tests passed');
