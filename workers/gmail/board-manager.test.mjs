import assert from 'node:assert/strict';
import { boardManagerLetter } from './board-manager.mjs';

const blank = boardManagerLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§|breach/);
assert.match(blank, /^To our management company\n\nI am writing on behalf of the Board of Directors about the services/);
assert.match(blank, /by 2026-12-28:/);
const n = boardManagerLetter({ kind: 'notice', company: 'Summit Property Management', problems: 'two snow-plow invoices from January are unpaid and we were charged twice for the pool service in March', hoaName: 'Oak Hollow HOA', name: 'Ana Reyes', role: 'President', today: '2026-12-18' });
assert.match(n, /^To Summit Property Management\n\nI am writing on behalf of the Board of Directors of Oak Hollow HOA/);
assert.match(n, /What has not been done: two snow-plow invoices[^\n]*March\./);
assert.match(n, /a credit for anything billed in error/);
assert.match(n, /\n\nAna Reyes\nPresident\nOak Hollow HOA$/);
const h = boardManagerLetter({ kind: 'handover', endDate: 'January 31, 2027', successor: 'Crest Community Management', problems: 'x', today: '2026-12-18' });
assert.match(h, /end of the management agreement on January 31, 2027\./);
assert.match(h, /turn over the following to Crest Community Management by 2026-12-28/);
assert.match(h, /removal of your signature authority[\s\S]*6\. Keys, fobs, gate codes[\s\S]*final accounting/);
assert.doesNotMatch(h, /What has not been done/);
const f = boardManagerLetter({ kind: 'former', endDate: 'March 3', problems: 'the treasurer wiped the association email', hoaName: 'Pine HOA', name: 'Ana Reyes', today: '2026-12-19' });
assert.match(f, /^To the former directors and officers/);
assert.match(f, /as of March 3/);
assert.match(f, /by 2026-12-29/);
assert.match(f, /give the bank the record of the change in directors/);
assert.doesNotMatch(f, /management agreement|police/);
for (const [when, want] of [['November 12 election', ' as of November 12, and'], ['March 3, 2026', ' as of March 3, 2026, and'], ['the last election', ' (the last election), and']])
  assert.ok(boardManagerLetter({ kind: 'former', company: 'Bill Moss', endDate: when }).includes(`no longer hold office${want}`), when);
assert.match(boardManagerLetter({ kind: 'former', company: 'Bill Moss' }), /^To Bill Moss\n/);
console.log('board-manager tests passed');
{
  const x = boardManagerLetter({ kind: 'nonrenew', company: 'Summit', endDate: 'March 1, 2027', hoaName: 'Oak Hollow', name: 'Ana Reyes' });
  assert.match(x, /will not renew[\s\S]*March 1, 2027[\s\S]*confirm in writing/);
  assert.doesNotMatch(x, /\[|undefined/);
}
