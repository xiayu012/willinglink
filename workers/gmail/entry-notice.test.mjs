import assert from 'node:assert/strict';
import { entryNoticeLetter } from './entry-notice.mjs';

const blank = entryNoticeLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am writing about the association's request to enter my home\.\n\nPlease send me, by December 25, 2026:/);
assert.match(blank, /2\. Written notice of the date, the time window and the purpose/);
assert.doesNotMatch(blank, /purpose I was given|Times that work|do not fine me/);

const full = entryNoticeLetter({ kind: 'refused', where: 'my unit 4B.', purpose: 'an electrical panel inspection', times: 'weekdays after 5 pm', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 4B', today: '2026-12-18' });
assert.match(full, /demand to enter my unit 4B\. I am not refusing access/);
assert.match(full, /The purpose I was given: an electrical panel inspection\./);
assert.match(full, /Times that work for me: weekdays after 5 pm\./);
assert.match(full, /please do not fine me or enter without me/);
assert.match(full, /\n\nAna\nUnit 4B$/);

const done = entryNoticeLetter({ kind: 'happened', where: 'my back yard', when: 'December 10', today: '2026-12-18' });
assert.match(done, /entered my back yard on December 10 without notice to me\./);
assert.match(done, /2\. Who entered, on whose instruction, for what purpose, and what was done\./);
console.log('entry-notice tests passed');
