import assert from 'node:assert/strict';
import { directorRecordLetter } from './director-record.mjs';

const blank = directorRecordLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§|illegal|invalid/);
assert.match(blank, /^To every member of the Board of Directors\n\nI am writing as a director/);
assert.match(blank, /by 2026-12-28, to:\n1\. Place this matter on the agenda[\s\S]*\n2\. Attach this memo to the minutes/);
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
{
  const { courtStep, ownersTurnoutLetter } = await import('./court-step.mjs');
  const de = directorRecordLetter({ asks: ['meeting'], state: 'Delaware' });
  assert.match(de, /What it costs if we do not:[\s\S]*§215\(d\)[\s\S]*send this to every owner/);
  assert.doesNotMatch(directorRecordLetter({ asks: ['meeting'], state: 'Texas' }), /What it costs|§/);
  assert.doesNotMatch(directorRecordLetter({ asks: ['documents'], state: 'Delaware' }), /§/);
  const wa = directorRecordLetter({ asks: ['documents'], state: 'Washington' });
  assert.match(wa, /If the association is incorporated as a nonprofit corporation, Wash\. Rev\. Code §24\.03A\.235 provides that a director/);
  assert.match(directorRecordLetter({ asks: ['access'], state: 'Connecticut' }), /§33-1239 provides that a director is entitled to inspect and copy/);
  assert.doesNotMatch(directorRecordLetter({ asks: ['vote'], state: 'Washington' }), /§24\.03A\.235/);
  assert.doesNotMatch(directorRecordLetter({ asks: ['documents'], state: 'Florida' }), /provides that/);
  assert.doesNotMatch(directorRecordLetter({ asks: ['documents'] }), /provides that|undefined/);
  assert.match(courtStep('Florida').join(' '), /receiver[\s\S]*all of us pay/);
  assert.equal(courtStep('Texas').length, 0);
  const o = ownersTurnoutLetter({ state: 'Oregon', when: 'May 3' });
  assert.match(o, /ORS 65\.207[\s\S]*ORS 94\.642[\s\S]*I will attend on May 3\./);
  assert.doesNotMatch(ownersTurnoutLetter({}), /§|undefined|\n\n\n/);
}
// 董事自己召集董事会（2026-12-23，18df650）
{
  const { boardCallNotice, callersNeeded, callLaw, BOARD_CALL } = await import('./board-call.mjs');
  assert.equal(callersNeeded({ state: 'California', role: 'Secretary' }), 0);
  assert.equal(callersNeeded({ state: 'California', role: 'Treasurer' }), 1);
  assert.equal(callersNeeded({ state: 'California', joined: 'Bo Lee' }), 0);
  assert.equal(callersNeeded({ state: 'Georgia', seats: '5' }), 0);
  assert.equal(callersNeeded({ state: 'Georgia', seats: '7' }), 1);
  assert.equal(callersNeeded({ state: 'Georgia' }), null);
  assert.equal(callersNeeded({ state: 'Minnesota' }), 0);
  assert.equal(callersNeeded({ state: 'Delaware', seats: '4', joined: 'Bo and Cy' }), 0);
  assert.equal(callersNeeded({ state: 'Delaware', seats: '4', joined: 'Bo' }), 1);
  assert.equal(callersNeeded({ state: 'Texas', seats: '3' }), undefined);
  assert.equal(callLaw('Florida'), '');
  for (const s of Object.keys(BOARD_CALL)) assert.match(callLaw(s), /may call a board meeting/);
  const memo = directorRecordLetter({ asks: ['vote', 'closed'], state: 'California', role: 'Secretary', today: '2026-12-23' });
  assert.match(memo, /§7211\(a\)\(1\) the chair[^\n]*may call a board meeting, unless our articles or bylaws say otherwise\. I would rather the board set the date together\. If it has not by 2027-01-02, I will send the notice/);
  assert.match(memo, /2\. About the closed session I was asked to leave[\s\S]*I will step out when the board discusses/);
  const f = { state: 'California', role: 'Secretary', when: 'January 12, 2027 at 7 pm', agenda: 'the reserve study; the gate contract', hoaName: 'Oak HOA', name: 'Sam' };
  const n = boardCallNotice(f);
  assert.match(n, /As secretary of the association, I call a special meeting[\s\S]*Date and time: January 12, 2027 at 7 pm\n[\s\S]*1\. The reserve study\n2\. The gate contract\n3\. A vote[\s\S]*at least four days' notice[\s\S]*Sam\nSecretary$/);
  assert.equal(boardCallNotice({ ...f, when: '' }), '');
  assert.equal(boardCallNotice({ ...f, role: '' }), '');
  assert.doesNotMatch(n + memo, /undefined|\[|\.\./);
}
// 多数不理的董事（2026-12-23，1psig51）
{
  const { ASSENT, RELY, assentLaw, relyLaw, dissentNote, outvotedDirector, figureInDoubt } = await import('./director-duty.mjs');
  for (const s of Object.keys(ASSENT)) assert.match(assentLaw(s), /^(If the association is incorporated|Under ORS)[^\n]*\.$/);
  for (const s of Object.keys(RELY)) assert.match(relyLaw(s), /may rely on reports/);
  assert.equal(assentLaw('Texas') + relyLaw('Georgia') + assentLaw(''), '');
  const issue = 'The insurance line was raised about $25,000 above the budget we agreed, and I asked the board to meet and got no reply';
  const m = directorRecordLetter({ issue, asks: ['meeting', 'figures', 'minutes'], state: 'Colorado', agenda: 'the insurance line; bids from other managers', today: '2026-12-23' });
  assert.match(m, /written quote[\s\S]*Attach this memo to the minutes[\s\S]*§7-128-401\(3\)[\s\S]*this figure is in question\.[\s\S]*Why the record matters to each of us: if the association[\s\S]*§7-128-205\(5\)/);
  assert.doesNotMatch(m, /annual meeting|send this to every owner|undefined/);
  assert.match(directorRecordLetter({ issue: 'No annual meeting for three years', asks: ['meeting'], state: 'Colorado' }), /a court can step in/);
  const n = dissentNote({ state: 'Colorado', agenda: 'the insurance line; bids from other managers', name: 'Ana' });
  assert.match(n, /1\. The insurance line\n2\. Bids from other managers[\s\S]*enter my dissent[\s\S]*§7-128-205\(5\)[\s\S]*Ana\nDirector$/);
  assert.doesNotMatch(dissentNote({}), /undefined|\[|§/);
  assert.equal(outvotedDirector("I'm on the board of a condo association. The other board members defer to the manager's owner on everything."), true);
  assert.equal(outvotedDirector("I'm the president of Oak Hollow HOA. Our management company left invoices unpaid."), false);
  assert.equal(outvotedDirector('The other board members ignore my emails. I am an owner.'), false);
  assert.equal(figureInDoubt('This week the manager emailed that there is suddenly a $25,000 deficit.'), true);
}
console.log('director-record tests passed');
