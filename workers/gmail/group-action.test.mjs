import assert from 'node:assert/strict';
import { groupActionLetter } from './group-action.mjs';

for (const to of ['owners', 'lawyer', 'lender']) {
  const l = groupActionLetter({ to, today: '2026-12-17' });
  assert.doesNotMatch(l, /\[/);
  assert.doesNotMatch(l, /\.\./);
  assert.doesNotMatch(l, /§/);
  assert.match(l, /2026-12-31/);
  assert.match(l, /dissolve the association/);
}
const o = groupActionLetter({ to: 'owners', goal: 'amend', why: 'The declaration is out of date', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(o, /^Dear neighbors,/);
assert.match(o, /change the governing documents\. The declaration is out of date\. This usually takes a vote/);
assert.match(o, /not legal advice/);
assert.match(o, /\n\nAna\nUnit 3$/);
const lw = groupActionLetter({ to: 'lawyer', hoaName: 'Oak HOA', today: '2026-12-17' });
assert.match(lw, /on behalf of a group of owners in Oak HOA/);
assert.match(lw, /share the fee/);
const ln = groupActionLetter({ to: 'lender', today: '2026-12-17' });
assert.match(ln, /whether to dissolve the association\. We have not decided anything yet/);
assert.match(ln, /require notice to you, or your approval/);
assert.doesNotMatch(ln, /must|required to approve/i);
console.log('group-action tests passed');
