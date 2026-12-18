import assert from 'node:assert/strict';
import { reserveStudyLetter } from './reserve-study.mjs';

const blank = reserveStudyLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /Please send me, by December 31, 2026:/);
assert.match(blank, /1\. The date of the most recent reserve study/);
assert.doesNotMatch(blank, /5\. The board's decision/);

const ca = reserveStudyLetter({ problems: ['study', 'repairs'], item: 'repairing the roof', state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(ca, /: I do not know of a current reserve study; repairs the community needs are being put off\./);
assert.match(ca, /§5550\(a\)/);
assert.match(ca, /§5300\(a\) and \(b\)/);
assert.match(ca, /4\. The board's decision on repairing the roof/);
assert.match(ca, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(ca, /\.\./);
assert.doesNotMatch(reserveStudyLetter({ state: 'Texas', today: '2026-12-17' }), /§/);
console.log('reserve-study tests passed');
