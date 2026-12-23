import assert from 'node:assert/strict';
import { contactsNote, HOLDING, leaveBoardLetter, STAY } from './leave-board.mjs';

const p = { role: 'treasurer', lastDay: '2026-12-10', projects: 'Contracts for all vendors before work starts, half done; Rebuilding the books with the new service.', decided: 'Checks are signed only against approved invoices', holding: ['bank', 'records'], missing: 'the old bookkeeping files, which were on a stolen laptop', stay: 'role', name: 'Dana Fox', hoaName: 'Oak HOA', today: '2026-12-23' };
const l = leaveBoardLetter(p);
assert.match(l, /My time as Treasurer ended on December 10, 2026\.[\s\S]*Open work:\n- Contracts for all vendors before work starts, half done\n- Rebuilding the books with the new service\n/);
assert.match(l, /by January 2, 2027:\n1\. Name the person[\s\S]*2\. Take my name off the bank accounts/);
assert.match(l, /Handover list, to sign[\s\S]*- Access to the association's bank accounts: _+\n[\s\S]*Received for the board by: _+ {3}Date/);
assert.doesNotMatch(leaveBoardLetter({ today: '2026-12-23' }), /Handover list/);
assert.match(l, /If our documents allow a Treasurer who is not a director/);
assert.match(leaveBoardLetter({ today: '2026-12-23' }), /^To the Board of Directors\n\nMy time on the board has ended\./);
assert.match(contactsNote({ ...p, contact: 'board@oak.org' }), /I am no longer Treasurer of Oak HOA, since December 10, 2026\.[\s\S]*to board@oak\.org from now on/);
for (const stay of Object.keys(STAY)) for (const holding of [[], ['keys'], Object.keys(HOLDING)]) for (const q of [{}, p]) {
  const a = { ...q, stay, holding, today: '2026-12-23' };
  // 不引法条、不评论选举和别人、不提我们自己、没填的不留空
  assert.doesNotMatch((leaveBoardLetter(a) + contactsNote(a)).replace(/_{3,} {3}/g, ''), /§|undefined|null|\[|\.\.|(?<!_) {2}|\n\n\n|FretGone|—|\d{4}-\d\d-\d\d|votes against|faction/);
}
console.log('leave-board tests passed');
