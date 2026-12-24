import assert from 'node:assert/strict';
import { meetingAsks, meetingPageForNeighbors } from './annual-meeting-ready.mjs';
import { boardElectionLetter } from './board-election.mjs';

// r/fuckHOA 1svmd22：周四开年会
const p = { day: 'this Thursday', past: 'the 2025 vote on the covenants', seats: 'the bylaws set one member-at-large and the newsletter lists five', rule: '"The books, records and papers shall be subject to inspection by any member at the regular annual meeting."', running: 'president', hoaName: 'Oak HOA', name: 'Lee Poe', home: '4 Oak Lane' };
const b = boardElectionLetter({ problems: ['annual_meeting_coming_up', 'nomination', 'ballots'], state: 'Alabama', ...p });
const n = meetingPageForNeighbors(p);
assert.match(b, /annual meeting is on Thursday[\s\S]*2\. Bring the ballots[\s\S]*from the 2025 vote on the covenants[\s\S]*6\. Tell every owner now/);
assert.match(b, /Our bylaws say: “The books[\s\S]*annual meeting\.”/);
assert.doesNotMatch(b, /not given a fair way|by January|nomination deadline/);
assert.match(n, /^To every home in Oak HOA[\s\S]*running for president[\s\S]*signed proxy[\s\S]*a ballot to every home/);
// 什么都没填也通顺；不指控，不引法条，不提自己
const empty = [boardElectionLetter({ problems: ['annual_meeting_coming_up'] }), meetingPageForNeighbors({})];
for (const x of [b, n, ...empty]) assert.doesNotMatch(x, /undefined|\[|\.\.| {2}|§|FretGone|rigged|fraud|—/);
assert.match(empty[0], /annual meeting is coming up/);
assert.equal(meetingAsks({}).length, 5);
// 读帖 1n5voi1：整句不嵌进“tally from the …”
assert.equal(meetingAsks({ past: "minutes of the prior meeting do not show how many proxies were filed with the board secretary" }).length, 5);
assert.equal(meetingAsks({ past: "2025 vote on the covenants" }).length, 6);
assert.match(boardElectionLetter({ problems: ['annual_meeting_coming_up'], item: 'who keeps the minutes' }), /6\. Answer in writing: who keeps the minutes\./);
assert.match(boardElectionLetter({ problems: ['annual_meeting_coming_up'], day: 'The meeting is in a few weeks' }), /coming up/);
// 票被作废、被挡参选的，照旧各走各的
assert.match(boardElectionLetter({ problems: ['tossed', 'annual_meeting_coming_up'] }), /Votes cast in our election/);
console.log('annual-meeting tests passed');
if (process.argv.includes('--print')) console.log(b, '\n=====\n', n);

// 纽约：发给邻居的那页说明委托书能收回。
assert.match(meetingPageForNeighbors({ state: 'New York' }), /§609/);
assert.doesNotMatch(meetingPageForNeighbors({ state: 'Ohio' }), /§609/);
