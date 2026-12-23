import assert from 'node:assert/strict';
import { plannedJointItems, rulesVoteLetter } from './rules-vote.mjs';

const blank = rulesVoteLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /I am asking how this rule was adopted: the new rule\./);
assert.match(blank, /by December 31, 2026:/);

const full = rulesVoteLetter({ rule: 'the new pet limit', adoptedOn: 'October', problems: ['novote', 'nonotice'], hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /how this rule was adopted: the new pet limit\. I understand that was around October\. I do not know of any owner vote on it; owners were not told about it beforehand\./);
assert.match(full, /not to enforce it against me/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
// 1qzue6i：只是口头说的，还准备改章程。
const guest = 'if we are not there, only our children, siblings or parents may use the house';
const told = rulesVoteLetter({ rule: guest, problems: ['told', 'planned', 'unrecorded'], facts: 'We never rent the home or charge anyone', state: 'California', today: '2026-12-23' });
assert.match(told, /not been shown in writing: if we are not there/);
assert.match(told, /The facts: We never rent the home or charge anyone\./);
assert.match(told, /2\. If there is no such provision, confirm in writing/);
assert.match(told, /4\. If the association wants such a rule, send every owner/);
assert.doesNotMatch(told, /amendment as adopted|how this rule was adopted|\.\./);
assert.doesNotMatch(rulesVoteLetter({ rule: guest, problems: ['told'] }), /4\. /);
assert.match(rulesVoteLetter({ rule: guest, problems: ['planned'] }), /considering a new restriction/);
assert.equal(plannedJointItems(guest, ['told']).length, 0);
assert.equal(plannedJointItems(guest, ['planned']).length, 3);
console.log('rules-vote tests passed');
