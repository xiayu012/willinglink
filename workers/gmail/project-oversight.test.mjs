import assert from 'node:assert/strict';
import { agencyLetter, projectOversightLetter } from './project-oversight.mjs';

const blank = projectOversightLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /understand the work the association is planning\. Owners will pay/);
assert.match(blank, /1\. A copy of the signed contract/);
assert.match(blank, /5\. The payment schedule/);
assert.match(blank, /7\. The date of the board meeting/);

const some = projectOversightLetter({ project: 'roof replacement', cost: '$900,000', asks: ['contract', 'license'], hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(some, /the roof replacement the association is planning, which I understand will cost about \$900,000\./);
assert.match(some, /1\. A copy of the signed contract/);
assert.match(some, /2\. The bids the association received/);
assert.match(some, /3\. A copy of the contractor's license/);
assert.match(some, /4\. The warranty on the work/);
assert.doesNotMatch(some, /payment schedule/);
const pay = projectOversightLetter({ asks: ['payments'], today: '2026-12-17' });
assert.match(pay, /4\. The payment schedule/);
assert.match(projectOversightLetter({ asks: ['bids'], today: '2026-12-17' }), /signed contract[\s\S]*contractor's license/);
assert.match(some, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(some, /\.\./);
// 整段经过填进来时单独成句；说过的金额不写两遍
const long = projectOversightLetter({ project: 'dig out and deepen three retention ponds, paid by a $530,000 special assessment', cost: '$530,000', today: '2026-12-23' });
assert.match(long, /writing about a project the association is planning: dig out[^\n]*assessment\. Owners will pay/);
assert.equal(long.split('$530,000').length, 2);
assert.match(projectOversightLetter({ project: 'the replacement of the roofs', today: '2026-12-23' }), /understand the replacement of the roofs the association/);
// 政府部门要求的工程
const ordered = projectOversightLetter({ project: 'deepening of the three retention ponds', cost: 'about $530,000', agency: 'county', voted: true, today: '2026-12-23' });
assert.match(ordered, /cost about \$530,000\./);
assert.match(ordered, /report from the county, the permit[\s\S]*besides one lump sum[\s\S]*notice sent before the vote[\s\S]*date of the board meeting/);
assert.doesNotMatch(some, /lump sum|before the vote/);
assert.equal(agencyLetter({ project: 'x' }), '');
const office = agencyLetter({ agency: 'the county', project: 'deepening of the three retention ponds', cost: '$530,000', home: '8 Heron Loop', today: '2026-12-23' });
assert.match(office, /by January 6, 2027 if you can:/);
assert.match(office, /over how many years\?/);
for (const l of [long, ordered, office]) assert.doesNotMatch(l, /undefined|\.\.|§|FretGone|\n\n\n/);
console.log('project-oversight tests passed');
