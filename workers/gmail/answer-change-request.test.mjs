import assert from 'node:assert/strict';
import { answerChangeLetter as w, boardAnswersChange, changeInsurerLetter } from './answer-change-request.mjs';

const today = '2026-12-23';
const facts = { change: 'Solar panels', place: 'the roof', unit: '14 Aspen Row', received: 'December 10', done: true, shared: true, nextDoor: true, insured: true, permit: true, hoaName: 'Aspen Row HOA', name: 'Priya Shah', role: 'Secretary', today };
const yes = w(facts);
// 已经装好：不叫他拆，三十天内谈妥；协议跟在后面；不等于以后都能先斩后奏
assert.match(yes, /written answer about solar panels on the roof at 14 Aspen Row\. We received your request on December 10\./);
assert.match(yes, /not asking you to take it down\. It can stay if these points are settled by January 22, 2027:/);
assert.match(yes, /licensed roofer[\s\S]*dated photos/);
assert.match(yes, /does not mean that work may be done first/);
assert.match(yes, /AGREEMENT ABOUT A CHANGE[\s\S]*unless a licensed contractor finds in writing that it has another cause/);
assert.match(yes, /part of its premium/);
assert.match(yes, /Copy: the owner of the home that shares/);
// 还没装、在自己地上：没有协议，也不提拆
const own = w({ change: 'a cedar fence', today });
assert.match(own, /approves it on these conditions:/);
assert.doesNotMatch(own, /AGREEMENT|take it down|roofer|not approved/);
// 要材料、拒绝
assert.match(w({ decision: 'papers', change: 'a deck', papers: 'The survey; The color sample', today }), /has not refused it[\s\S]*4\. The survey\.\n5\. The color sample\./);
const no = w({ decision: 'refuse', change: 'a deck', reasons: 'It crosses the setback in section 5.1', done: true, today });
assert.match(no, /It crosses the setback in section 5\.1\.[\s\S]*before you have been heard/);
const ins = changeInsurerLetter(facts);
assert.match(ins, /An owner has put solar panels on the roof[\s\S]*not a claim/);
assert.doesNotMatch(ins, /14 Aspen/);
for (const x of [yes, own, no, ins, w({ today }), w({ decision: 'refuse', today }), changeInsurerLetter({ today })]) assert.doesNotMatch(x, /undefined|null|\[|\.\.|FretGone|§/);
// 谁在说话
assert.ok(boardAnswersChange("I'm on the board of an HOA in Colorado. A homeowner in a duplex had solar panels put on the roof without asking us."));
assert.ok(boardAnswersChange('We are a new board. An owner applied for a fence and we do not know what to say.'));
assert.ok(!boardAnswersChange('I installed solar panels and the board wants them down.'));
assert.ok(!boardAnswersChange("I'm on the board. The president wants to raise dues."));
{
  const { answerChangeLetter: l, earlierApprovalNotice: n } = await import('./answer-change-request.mjs');
  const a = l({ decision: 'earlier', change: 'The rust-colored mailbox', received: '2015', wouldAccept: 'Painting it black', name: 'Ana Reyes', role: 'President', today: '2026-12-23' });
  assert.match(a, /The approval stands/);
  assert.doesNotMatch(a, /undefined|\[/);
  const b = n({ change: 'The rust-colored mailbox' });
  assert.match(b, /including the directors' homes/);
  if (process.argv.includes('--print')) console.log('#####', a, '\n====\n', b);
}
console.log('answer-change-request tests passed');
