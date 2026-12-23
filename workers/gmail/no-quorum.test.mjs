import assert from 'node:assert/strict';
import { boardAfterNoQuorum, budgetWithoutQuorum, challengeLimit, challengeStep, nextMeetingNote, noQuorumLetter, noQuorumSteps } from './no-quorum.mjs';

const said = 'We\'re in a condo in Washington state. The HOA wanted to pass new rules and the annual budget at our annual meeting, but there was no quorum. The board says they can just pass them on their own. They did not let the people who came vote on the budget.';
assert.ok(boardAfterNoQuorum(said));
for (const x of ['We didn\'t have a quorum, so the board went ahead and adopted the new rules.', 'Quorum was not met. Now the directors say they will approve the budget themselves.', 'We never get a quorum and the board just decides everything.']) assert.ok(boardAfterNoQuorum(x), x);
for (const x of ['We never reach a quorum. How do we get more owners to come?', 'The board passed a new rule at its meeting.', 'What is a quorum for a board meeting?']) assert.ok(!boardAfterNoQuorum(x), x);

const v = { rule: 'the new rules and the annual budget', problems: ['noquorum', 'nonotice'], state: 'Washington', condo: true, meetingOn: 'December 3', name: 'Ana', home: 'Unit 5', today: '2026-12-23' };
const l = noQuorumLetter(v);
assert.match(l, /who decides it: the owners or the board/);
assert.match(l, /RCW §?\s?64\.90\.525[^.]*[\s\S]{0,120}whether or not a quorum is present/);
assert.match(l, /only seen minutes afterwards/);
assert.match(l, /January 6, 2027/);
assert.doesNotMatch(l, /undefined|\[|\billegal\b|FretGone/);
assert.match(nextMeetingNote(v), /staying home does not count as a no/);
// 没说预算、没读到法条的州：不提预算，也不提期限
const plain = noQuorumLetter({ ...v, rule: 'the new parking rules', state: 'Ohio', problems: ['noquorum'] });
assert.doesNotMatch(plain, /budget|limited time/);
assert.equal(challengeStep('Ohio').length, 0);
assert.equal(challengeLimit('Washington')?.days, 90);
assert.equal(challengeLimit('Louisiana', true), null);
// 名单里的每个州都真能拿到那条预算法
for (const s of ['Alaska', 'Colorado', 'Delaware', 'Nevada', 'North Carolina', 'Vermont', 'Washington', 'West Virginia', 'Alabama', 'Maine', 'Missouri', 'Nebraska', 'New Hampshire', 'New Mexico']) assert.ok(budgetWithoutQuorum(s, true)?.law, s);
assert.ok(budgetWithoutQuorum('Kentucky')?.law);
assert.equal(budgetWithoutQuorum('Arizona', true), null);
assert.equal(budgetWithoutQuorum('Maine'), null);
assert.ok(noQuorumSteps(v.rule, 'Washington', true).some((x) => /90 days/.test(x.title)));
console.log('no quorum ok');
