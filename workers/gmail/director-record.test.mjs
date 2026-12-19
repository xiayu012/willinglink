import assert from 'node:assert/strict';
import { directorRecordLetter } from './director-record.mjs';

const blank = directorRecordLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§|illegal|invalid/);
assert.match(blank, /^To every member of the Board of Directors\n\nI am writing as a director/);
assert.match(blank, /by 2026-12-28, to:\n1\. Place this matter on the agenda[\s\S]*\n2\. Record in the minutes/);
assert.match(blank, /\n\nDirector$/);
const l = directorRecordLetter({ issue: 'The president signed a $40,000 paving contract last week without a board vote', asks: ['documents', 'access', 'bogus'], documents: 'the paving contract and the two other bids', position: 'the contract should be paused until the board votes', hoaName: 'Oak Hollow HOA', name: 'Ana Reyes', role: 'Treasurer', today: '2026-12-18' });
assert.match(l, /on the record\.\nThe president signed a \$40,000 paving contract last week without a board vote\.\nMy position: the contract should be paused until the board votes\./);
assert.match(l, /1\. Send every director the following: the paving contract and the two other bids\.\n2\. Give me the same access/);
assert.doesNotMatch(l, /3\. /);
assert.match(l, /\n\nAna Reyes\nTreasurer\nOak Hollow HOA$/);
const mt = directorRecordLetter({ asks: ['meeting'], when: 'June 12 at 7 pm', agenda: 'the dog complaint.', bylaw: 'Article 5, section 2', today: '2026-12-18' });
assert.match(mt, /by 2026-12-23, to:\n1\. Set a date for a board meeting\. I propose June 12 at 7 pm\. If that does not work for you[\s\S]*Agenda: the dog complaint\.[\s\S]*\(Article 5, section 2\)/);
const mt0 = directorRecordLetter({ asks: ['meeting'] });
assert.match(mt0, /Set a date for a board meeting\. Reply with two dates/);
assert.doesNotMatch(mt0, /let directors call/);
console.log('director-record tests passed');
