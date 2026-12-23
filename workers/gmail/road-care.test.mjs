import assert from 'node:assert/strict';
import { roadContractorNote, roadJob } from './road-care.mjs';
import { writtenAnswerLetter } from './written-answer.mjs';

const q = 'Who pays if the truck that delivers shingles damages our streets?';
assert.equal(roadJob(q), true);
assert.equal(roadJob('Can a contractor truck park on the street overnight?'), false);
assert.equal(roadJob('Who repairs the damaged asphalt in our streets?'), false);
const l = writtenAnswerLetter({ kind: 'responsible', question: q });
assert.match(l, /\n3\. Who gave the answer[^\n]*\n4\. Whether our streets belong[^\n]*\n5\. How the association would show/);
assert.match(l, /let a paving company both sides accept look at it/);
assert.doesNotMatch(writtenAnswerLetter({ kind: 'meaning', question: 'Does the cleanliness rule cover spider webs?' }), /paving|garbage trucks/);
const n = roadContractorNote({ name: 'Ana Reyes', home: '12 Elm Street' });
assert.match(n, /for the work at 12 Elm Street/);
assert.doesNotMatch(n + l, /FretGone|undefined/);
console.log('road care ok');
