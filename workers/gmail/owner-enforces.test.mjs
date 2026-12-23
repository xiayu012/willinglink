import assert from 'node:assert/strict';
import { ENFORCE_STATES, enforceLaw, ownerEnforcesLine } from './owner-enforces.mjs';
import { neighborRulesBoardLetter } from './neighbor-rules.mjs';

// 佛州独栋小区（r/HOA 1b4g6x6）：以前只有佛州公寓和加州有这一句。
const letter = neighborRulesBoardLetter({ problem: 'changed_without_approval', what: 'Fifty palms were planted', state: 'Florida', today: '2026-12-23' });
assert.match(letter, /720\.305\(1\) lets the association or any member bring an action/);
assert.match(letter, /I would rather the association handle it\./);
// 只读到公寓法的州，独栋小区不许引。
assert.equal(ownerEnforcesLine('Hawaii'), '');
assert.match(ownerEnforcesLine('Hawaii', true), /^In the communities it covers, /);
assert.equal(ownerEnforcesLine('Texas', true), '');
assert.equal(ownerEnforcesLine('constructor'), '');
// 虫鼠、进我院子拍照，不是对方违反章程。
for (const problem of ['pests', 'entering']) assert.doesNotMatch(neighborRulesBoardLetter({ problem, state: 'California', today: '2026-12-23' }), /5975/);
for (const s of ENFORCE_STATES) for (const c of [true, false]) {
  const law = enforceLaw(s, c);
  if (law) assert.ok(/^https:/.test(law.url) && !/sue|lawsuit/i.test(ownerEnforcesLine(s, c)), s);
}
console.log('owner enforces ok');
