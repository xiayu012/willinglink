import assert from 'node:assert/strict';
import { boardProposalLetter, proposalJointItems, votersNotice } from './board-proposal.mjs';
import { ballotSaid, vagueQuestions } from './vague-ballot.mjs';

const clause = 'regulate the use of non-family fractionally owned properties and the conduct of fractional owners while they are occupying these homes';
const a = { kind: 'draft', ownersVote: true, vague: true, ballotOut: true, slanted: true, clause, name: 'Kim', today: '2026-12-23' };
const l = boardProposalLetter(a);
assert.match(l, /brothers and sisters who inherited/);
assert.match(l, /Who counts as family/);
assert.match(l, /without asking the owners again/);
assert.match(l, /same for every home may solve it/);
assert.deepEqual([...l.matchAll(/^(\d+)\. /gm)].map((m) => +m[1]), [1, 2, 3, 4, 5]);
assert.doesNotMatch(l, /What I ask to change|undefined|illegal|invalid/);
assert.doesNotMatch(boardProposalLetter({ ...a, slanted: false }), /neutral wording/);
assert.match(votersNotice(a).body, /What it does not tell us[\s\S]*wait for the board's answer/);
assert.equal(proposalJointItems(a).length, 3);
assert.equal(proposalJointItems({ ...a, director: true }).length, 0);
// 没勾的照旧
const old = boardProposalLetter({ kind: 'draft', ownersVote: true, proposal: 'no fine for a first violation' });
assert.match(old, /Please change it before the vote[\s\S]*1\. Put this part to its own vote/);
assert.doesNotMatch(old, /does not say enough|Withdraw/);
// 和合伙买房无关的，不提兄弟合买
assert.doesNotMatch(vagueQuestions('the board may adopt reasonable limits on pets').join(' '), /brothers|family|leases/);

assert.deepEqual(ballotSaid('My HOA sent out a ballot. The entire ballot uses incredibly biased (and intentionally vague) wording'), { ballotOut: true, slanted: true, vague: true });
assert.deepEqual(ballotSaid('The fence is ugly and the rule is vague'), {});
assert.equal(ballotSaid('We will vote on the new bylaws in March').ballotOut, false);
console.log('vague ballot tests passed');
