import assert from 'node:assert/strict';
import { projectOversightLetter } from './project-oversight.mjs';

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
console.log('project-oversight tests passed');
