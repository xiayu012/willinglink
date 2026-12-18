import assert from 'node:assert/strict';
import { developerTurnoverLetter } from './developer-turnover.mjs';

const blank = developerTurnoverLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /^To the developer and the manager\n\nI am an owner\. I am asking for a clear plan to hand the association over to the owners\./);
assert.match(blank, /Please send me, by December 31, 2026:/);
assert.doesNotMatch(blank, /5\. /);

const full = developerTurnoverLetter({ problems: ['control', 'promised'], since: 'March 2023', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /I am an owner in Oak HOA since March 2023\./);
assert.match(full, /because the developer still appoints or controls the board; some of the amenities promised to buyers are not finished\./);
assert.match(full, /5\. The schedule for completing the amenities/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
console.log('developer-turnover tests passed');
