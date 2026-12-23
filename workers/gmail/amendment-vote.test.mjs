import assert from 'node:assert/strict';
import { amendmentBallot, amendmentVoteLetter as L, bansShort, itemsOf, rentedHomesLetter, shareLine, voteNotes, writtenRoute } from './amendment-vote.mjs';
import { amendmentShare, rentalReach } from './amendment-vote-law.mjs';

const a = { state: 'North Carolina', homes: '200', changes: '1. No rentals shorter than 30 days\n- No more than 20% of homes rented at once', reason: 'neighbors complain about noise', rental: true, rented: 'sale', hoaName: 'Maple Glen', name: 'Ana Reyes', role: 'President', replyTo: 'board@x.example', today: '2026-12-23' };
assert.deepEqual(itemsOf(a.changes), ['No rentals shorter than 30 days', 'No more than 20% of homes rented at once']);
const ask = L({ ...a, rented: '' });
assert.match(ask, /this is not a vote\. Neighbors complain[\s\S]*own vote:\n1\. No rentals[\s\S]*not decided what happens[\s\S]*134 of our 200 homes[\s\S]*January 6, 2027/);
const vote = L({ ...a, stage: 'vote', voteBy: 'on February 20, 2027' });
assert.match(vote, /vote on each one separately[\s\S]*on a lease today may keep[\s\S]*count the ballots on February 20, 2027\. [\s\S]*You may vote no/);
assert.doesNotMatch(vote, /reaches every home/);
assert.match(L({ ...a, stage: 'vote', shortAll: true }), /limit on short stays reaches every home/);
// 当地条文护着已经在用的人，就不写“每一户都管”
assert.doesNotMatch(L({ ...a, state: 'Idaho', stage: 'vote', shortAll: true }), /reaches every home/);
assert.match(L({ ...a, state: 'Florida', stage: 'vote', shortAll: true, rented: 'all' }), /§720\.306\(1\)\(h\)/);
assert.doesNotMatch(L({ ...a, state: 'Florida', stage: 'vote', rented: 'all' }), /also reaches homes that are rented/);
assert.equal((amendmentBallot(a).match(/\( \) Yes/g) ?? []).length, 2);
const done = L({ ...a, stage: 'done', results: 'Short stays: passed, 151 yes', recorded: 'Book 8, page 4', starts: 'March 9, 2027' });
assert.match(done, /1\. Short stays: passed[\s\S]*recorded: Book 8, page 4\. The new rules apply from March 9, 2027/);
assert.match(rentedHomesLetter(a), /under the new limits/);

// 票数：文件只能要求更多、不能更少；有上限的州按上限；刚好过半是多一票
assert.equal(amendmentShare({ state: 'North Carolina', docs: 60, homes: 200 })?.homes, 134);
assert.equal(amendmentShare({ state: 'North Carolina', docs: 90, homes: 200 })?.homes, 180);
assert.equal(amendmentShare({ state: 'Texas', docs: 75, homes: 100 })?.homes, 67);
assert.equal(amendmentShare({ state: 'Nevada', homes: 200 })?.homes, 101);
assert.equal(amendmentShare({ state: 'Virginia', homes: 9 })?.homes, 6);
assert.equal(amendmentShare({ state: 'Kansas' }), null);
assert.equal(amendmentShare({ state: 'Kansas', docs: 75, homes: 100 })?.homes, 75);
assert.match(shareLine({ ...a, state: 'Connecticut' }), /limits renting passes only if owners holding at least 80%[^]*§47-236\(f\)[^]*Any other change needs at least 67%/);
assert.doesNotMatch(shareLine({ ...a, docsPct: '90' }), /47F/);
assert.equal(bansShort({ ...a, changes: 'No more than 20% rentals' }), false);
assert.match(rentalReach('North Carolina', true).note, /every owner/);
assert.match(voteNotes(a).recorded, /47F-2-117\(c\)/);
for (const stage of ['ask', 'vote', 'done']) for (const x of [{}, a, { ...a, rental: false, changes: 'One change' }]) {
  const y = L({ ...x, stage });
  assert.doesNotMatch(y, /\[|undefined|\.\.|null| {2}|\n\n\n|FretGone/, y);
}
// 章程允许书面签署通过：信和同意书，不说开会投票
{
  const w = { ...a, stage: 'vote', written: true, state: 'Florida', docsPct: '67', homes: '100' };
  assert.match(L(w), /sign for[^]*67 of our 100 homes/);
  assert.match(amendmentBallot(w), /^Written consent[^]*Signature/);
  assert.doesNotMatch(L(w), /ballot|For the board/i);
  assert.equal(writtenRoute('may be amended by a vote of 67% OR by a written instrument signed by 67%'), true);
  assert.equal(writtenRoute('we want a written answer from the board'), false);
}
console.log('amendment-vote tests passed');
