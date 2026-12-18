import assert from 'node:assert/strict';
import { violationResponseLetter } from './violation-response.mjs';

const blank = violationResponseLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am replying to the violation notice I received\.\n\nPlease send me, by 2027-01-01:/);
assert.match(blank, /3\. Exactly what I am expected to do, and by what date\.\n4\. What happens next/);
assert.match(blank, /please do not fine me/);

const full = violationResponseLetter({ stance: 'disagree', about: 'weeds in my front yard.', noticeDate: 'December 3, 2026', side: 'The plants are native wildflowers I planted in the bed, not weeds', hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /I am replying to the violation notice dated December 3, 2026 about weeds in my front yard\.\nI do not believe I have broken a rule\.\nThe plants are native wildflowers I planted in the bed, not weeds\./);
assert.match(full, /2\. The evidence: any photo/);
assert.match(full, /\n\nAna\n12 Elm St$/);

const fixed = violationResponseLetter({ stance: 'fixed', hold: false, today: '2026-12-18' });
assert.match(fixed, /has already been corrected\./);
assert.match(fixed, /3\. Written confirmation that the matter is closed/);
assert.doesNotMatch(fixed, /4\. |do not fine me/);
assert.match(violationResponseLetter({ stance: 'unclear' }), /does not tell me clearly/);
console.log('violation-response tests passed');
