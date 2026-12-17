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
const jb = groupActionLetter({ to: 'board', goal: 'request', ask: 'repair the front gate', why: 'It has been broken for two months', signers: 'Ana Ruiz, Unit 3; Ben Lee, Unit 5', hoaName: 'Oak HOA', today: '2026-12-17' });
assert.match(jb, /Together we ask the board to repair the front gate\. It has been broken for two months\./);
assert.match(jb, /by 2026-12-31, to the first person who signed below/);
assert.match(jb, /1\. Ana Ruiz, Unit 3\n2\. Ben Lee, Unit 5$/);
assert.doesNotMatch(jb, /\[|\.\./);
const jo = groupActionLetter({ to: 'owners', goal: 'request', ask: 'repair the front gate', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(jo, /ask the board together to repair the front gate\./);
assert.match(jo, /with your name and your address or unit/);
assert.match(groupActionLetter({ to: 'board', goal: 'request', name: 'Ana', home: 'Unit 3', today: '2026-12-17' }), /1\. Ana, Unit 3/);
assert.match(groupActionLetter({ to: 'board', goal: 'request', ask: 'fix the gate', why: 'the gate is broken', today: '2026-12-17' }), /fix the gate\. The gate is broken\./);
const counted = groupActionLetter({ to: 'owners', counted: true, today: '2026-12-17' });
assert.match(counted, /copying FretGone, a service that keeps the count of replies for me, so please use Reply all\./);
assert.doesNotMatch(groupActionLetter({ to: 'owners', today: '2026-12-17' }), /FretGone/);
assert.match(groupActionLetter({ to: 'owners', goal: 'request', ask: 'fix the gate', counted: true, today: '2026-12-17' }), /Reply all/);
console.log('group-action tests passed');
