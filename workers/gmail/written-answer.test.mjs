import assert from 'node:assert/strict';
import { writtenAnswerLetter } from './written-answer.mjs';

const blank = writtenAnswerLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am asking for the association's answer to a question, in writing\./);
assert.match(blank, /Please reply by 2027-01-01 with:/);
assert.doesNotMatch(blank, /My question|told so far|do not fine/);

const full = writtenAnswerLetter({ kind: 'applies', question: 'Does the cleanliness rule cover spider webs on my porch', told: 'the manager said yes by phone', hold: true, hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /^To the Board of Directors and the manager, Oak HOA/);
assert.match(full, /whether a rule applies to my situation\./);
assert.match(full, /My question: Does the cleanliness rule cover spider webs on my porch\./);
assert.match(full, /What I have been told so far: the manager said yes by phone\./);
assert.match(full, /2\. The exact provision it relies on/);
assert.match(full, /please do not fine me/);
assert.match(full, /\n\nAna\n12 Elm St$/);
assert.match(writtenAnswerLetter({ kind: 'responsible' }), /who is responsible for this/);
assert.match(writtenAnswerLetter({ kind: 'allowed', question: 'Can I park my work van in my driveway?' }), /Before I go ahead[\s\S]*My question: Can I park my work van in my driveway\?\n/);
{
  const { writtenAnswerLetter } = await import('./written-answer.mjs');
  assert.match(writtenAnswerLetter({}), /asked and was not answered/);
}
console.log('written-answer tests passed');
