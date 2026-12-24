import assert from 'node:assert/strict';
import { boardConductLetter } from './board-conduct.mjs';
import { equalEnforcementLetter } from './equal-enforcement.mjs';
import { harassmentStatement } from './harassment-order.mjs';
import { boardNeverAnswers, INQUIRY_STATES, inquiryRule, mustCertify, splitQuestions } from './owner-inquiry.mjs';
import { towNoticeLetter } from './tow-notice.mjs';
import { writtenAnswerLetter } from './written-answer.mjs';

// 佛州只管公寓；华盛顿哪种都管；别的州不用挂号
assert.equal(mustCertify({ state: 'Florida' }), true);
assert.equal(mustCertify({ state: 'Florida', notCondo: true }), false);
assert.equal(mustCertify({ state: 'Washington', notCondo: true }), true);
assert.equal(mustCertify({ state: 'Nevada' }), false);
assert.equal(inquiryRule({ state: 'Ohio' }), null);
assert.deepEqual(splitQuestions('1. Who approved the repairs?\n2. What rule covers visitors'), ['Who approved the repairs?', 'What rule covers visitors.']);
assert.equal(splitQuestions('Who approved it? When was the vote?').length, 2);

for (const [x, want] of [
  ['My emails are never answered.', true],
  ['I emailed the board three times and nobody responded', true],
  ['They ignore my letters.', true],
  ['The letter says I will not be fined.', false],
  ['The board answered my email the same day.', false],
  ['邮件发了好几封都没人回', true],
]) assert.equal(boardNeverAnswers(x), want, x);

const fl = writtenAnswerLetter({ question: 'Who approved the repairs paid on handwritten receipts? Why was the car towed without notice?', silent: true, state: 'Florida', hoaName: 'Palm Condominium', name: 'Ana', home: 'Unit 3', today: '2026-12-23' });
assert.match(fl, /Sent by certified mail[\s\S]*have not had an answer[\s\S]*1\. Who approved[^\n]*\?\n2\. Why was/);
assert.match(fl, /reply within 30 days after you receive this letter with:\n1\. The association's answer to each question\./);
assert.match(fl, /§718\.112\(2\)\(a\)2/);
assert.doesNotMatch(fl, /2027|\[|undefined/);
const oh = writtenAnswerLetter({ question: 'What does the rule mean?', today: '2026-12-23' });
assert.doesNotMatch(oh, /certified|§/);
assert.match(oh, /Please reply by 2027-01-06 with/);
for (const state of INQUIRY_STATES) assert.doesNotMatch(writtenAnswerLetter({ question: 'x', state }), /\[|undefined|\.\./, state);

// 动了手：要那个人回避，换联系人，带报警那句；佛州公寓的这一封就是挂号的书面询问
const h = boardConductLetter({ kind: 'hands', who: 'the board president', what: 'She grabbed my arm and said "watch my back"', police: 'I filed a police report', state: 'Florida', today: '2026-12-23' });
assert.match(h, /the board president, who put hands on me or threatened me in person\./);
assert.match(h, /Police: I filed a police report\./);
assert.match(h, /the board president will not approach or contact me[\s\S]*someone other than the board president[\s\S]*not to vote on it[\s\S]*Keep any camera recordings/);
assert.match(h, /within 30 days after you receive this letter[\s\S]*§718\.112\(2\)\(a\)2/);
assert.doesNotMatch(h, /after I spoke up|2027/);
assert.match(boardConductLetter({ kind: 'rude', state: 'Florida', notCondo: true, today: '2026-12-23' }), /by 2027-01-06/);

const eq = equalEnforcementLetter({ uncited: true, cited: 'visitors', today: '2026-12-23' });
assert.match(eq, /enforces the rule about visitors\. As far as I can see/);
assert.doesNotMatch(eq, /I received a notice|hold any fine/);
assert.match(towNoticeLetter({ whose: "my late mother's car", when: 'three years ago' }), /My late mother's car was towed/);
assert.match(towNoticeLetter({}), /My vehicle was towed/);

const st = harassmentStatement({ other: 'the board president', relation: 'director', incidents: 'The president grabbed me by the arm and told me to watch my back.', latest: 'The president grabbed me by the arm' });
assert.match(st, /Who this person is to me: director\./);
assert.doesNotMatch(st, /The most recent time/);
console.log('owner-inquiry tests passed');
// cited 是一整句时，不套进 “the rule about …”。
{
  const { equalEnforcementLetter: f } = await import('./equal-enforcement.mjs');
  const x = f({ cited: 'I was ordered to take down a sign in my window', uncited: true });
  assert.match(x, /This is what happened: I was ordered to take down a sign in my window\. I would like to understand how the association enforces its rules\./);
  assert.doesNotMatch(f({ cited: 'I was told to remove my fence' }), /notice about I /);
  assert.match(f({ cited: 'my trash cans being visible' }), /notice about my trash cans being visible\./);
}
// 只限制孩子的规定：信里点出家庭状况歧视；只说玩具乱放的不点。
{
  const { violationResponseLetter: f } = await import('./violation-response.mjs');
  assert.match(f({ about: 'my children playing in the front yard', stance: 'disagree' }), /§3604/);
  assert.doesNotMatch(f({ about: "my kids' toys left in front", stance: 'disagree' }), /§3604/);
}
