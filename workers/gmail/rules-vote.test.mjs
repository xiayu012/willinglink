import assert from 'node:assert/strict';
import { rulesVoteLetter } from './rules-vote.mjs';

const blank = rulesVoteLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /I am asking how the new rule was adopted\./);
assert.match(blank, /by December 31, 2026:/);

const full = rulesVoteLetter({ rule: 'the new pet limit', adoptedOn: 'October', problems: ['novote', 'nonotice'], hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /how the new pet limit was adopted, which I understand was around October: I do not know of any owner vote on it; owners were not told about it beforehand\./);
assert.match(full, /not to enforce it against me/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
console.log('rules-vote tests passed');
