import assert from 'node:assert/strict';
import { boardElectionLetter } from './board-election.mjs';
import { calendarAsks, candidatesIn, electionFacts } from './election-calendar.mjs';

const said = 'We want to vote out the whole board at the annual meeting on March 3. We have five candidates who already turned in their forms. The nominating committee meets February 14, and the manager says ballots will be mailed February 21.';
assert.equal(candidatesIn(said), true);
assert.equal(candidatesIn('Two candidates have submitted forms but were rejected.'), false);
assert.equal(candidatesIn('Nobody told us how candidates sign up.'), false);
assert.deepEqual(electionFacts(`${said} I don't know the quorum number, I think it is 30 percent.`), { meetingDate: 'March 3', quorum: '30' });
assert.deepEqual(electionFacts('The nominating committee meeting is February 14.'), {});
assert.deepEqual(electionFacts('The annual meeting is scheduled for March 3, 2027 and quorum is 20%.'), { meetingDate: 'March 3, 2027', quorum: '20' });

const l = boardElectionLetter({ problems: ['squeezed'], when: 'March 3', calendar: 'the committee met in January before; this year it meets February 14', rule: '"A nominating committee of four members shall be appointed not less than thirty days prior."', state: 'Florida', kind: 'hoa', name: 'Ana', today: '2026-12-23' });
assert.match(l, /directors on March 3\. The dates set this year/);
assert.match(l, /\nThe committee met in January before; this year it meets February 14\.\n/);
assert.match(l, /Our documents say: “A nominating committee[^”]*prior\.”/);
assert.match(l, /720\.306/);
assert.match(l, /Please, by December 30, 2026:/);
assert.match(l, /signed proxy[^\n]*will be counted/);
assert.doesNotMatch(l, /718|little real chance|not given a fair way|FretGone|\[|undefined/);
// 选董事不能用委托票的，不提委托票
for (const x of [{ state: 'California' }, { state: 'Florida', kind: 'condo' }]) assert.doesNotMatch(calendarAsks(x).join(' '), /prox/i);
// 罢免会、作废选票各有自己的信
assert.match(boardElectionLetter({ problems: ['squeezed', 'recall'] }), /removing directors/);
assert.match(boardElectionLetter({ problems: ['squeezed'] }), /Please, by |before the meeting:/);
