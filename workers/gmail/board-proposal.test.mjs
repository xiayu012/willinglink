import assert from 'node:assert/strict';
import { boardProposalLetter } from './board-proposal.mjs';

const blank = boardProposalLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors\n\nI am asking the board to consider a proposal\./);
assert.match(blank, /2\. Take a vote on it, recorded in the minutes\./);
assert.match(blank, /confirm by January 1, 2027 that it is on the agenda/);
assert.doesNotMatch(blank, /The proposal:|Why:|Who supports/);

const full = boardProposalLetter({ kind: 'adopt', proposal: 'Trash cans may be at the curb from 6 pm the evening before pickup until 8 pm on pickup day', why: 'owners are fined for different things because no time is written down', support: '14 owners on Elm Street', speak: true, hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /^To the Board of Directors, Oak HOA\n\nI am asking the board to consider adopting a rule or policy\./);
assert.match(full, /The proposal: Trash cans may be at the curb[^\n]*pickup day\.\nWhy: owners are fined[^\n]*written down\.\nWho supports it: 14 owners on Elm Street\./);
assert.match(full, /2\. Let me speak for it at that meeting, and take a vote on it/);
assert.match(full, /\n\nAna\n12 Elm St$/);
assert.match(boardProposalLetter({ kind: 'drop', director: true }), /\n\nAs a member of the board, I am asking the board to consider dropping a rule or plan\./);
console.log('board-proposal tests passed');
{
  const v = boardProposalLetter({ kind: 'volunteer', proposal: 'weed and replant the bed at the entrance', offer: 'a Saturday of work and $400', today: '2026-12-19' });
  assert.match(v, /What we offer to put in: a Saturday of work and \$400\./);
  assert.match(v, /We will not start without written approval\.[\s\S]*call 811/);
  assert.doesNotMatch(full, /call 811/);
}
