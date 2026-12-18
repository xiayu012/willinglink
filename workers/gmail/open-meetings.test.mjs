import assert from 'node:assert/strict';
import { openMeetingsLetter } from './open-meetings.mjs';

const blank = openMeetingsLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am asking the board to hold, notice and open its meetings as the rules require\./);
assert.match(blank, /Please send me, by December 31, 2026:/);
assert.match(blank, /1\. The date, time and place of the next board meeting, with its agenda/);
assert.doesNotMatch(blank, /5\. /);

const ca = openMeetingsLetter({ problems: ['none', 'closed', 'outside'], since: 'March 2024', state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(ca, /: I do not know of any board meeting held recently; owners are not allowed to attend or speak; decisions seem to be made without a meeting\./);
assert.match(ca, /§4920\(a\) and \(d\)/);
assert.match(ca, /§4925/);
assert.match(ca, /§4950\(a\)/);
assert.match(ca, /since March 2024/);
assert.match(ca, /5\. A list of the decisions the board made/);
assert.match(ca, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(ca, /\.\./);
assert.doesNotMatch(openMeetingsLetter({ state: 'Texas', problems: ['minutes'], today: '2026-12-17' }), /§/);
console.log('open-meetings tests passed');
