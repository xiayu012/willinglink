import assert from 'node:assert/strict';
import { familyPage, familyText } from './answer-family.mjs';
import { ANSWER_FORMS, ANSWER_STATES, answerDeadline, answerPacket, answerStartMail, defendantsOf, filePart } from './answer-lawsuit.mjs';
import { LEGAL_AID } from './answer-aid.mjs';
import { ANSWER_LAW } from './answer-rules.mjs';
import { command, courtDateReference, isAnswer } from './court-date.mjs';
import { JURISDICTIONS } from './law-sweeps.mjs';

const today = '2026-12-23';
const on = (state, more = {}, now = today) => answerDeadline({ state, papers: 'summons', court: 'main', how: 'hand', served: 'December 21, 2026', ...more }, now);

// 1) 56 个辖区都有规则，天数在合理范围里
assert.deepEqual([...ANSWER_STATES].sort(), [...JURISDICTIONS].sort());
for (const [s, r] of Object.entries(ANSWER_LAW)) assert.ok(/^https:\/\//.test(r.url) && r.law && (r.kind === 'return' ? r.days === 0 : r.days >= 20 && r.days <= 35), s);

// 2) 日子：送达第二天起算；周末和假日往前退，不往后赌
assert.equal(on('Florida').due, '2027-01-10');
assert.equal(on('Florida').fileBy, '2027-01-08'); // 1 月 10 日是周日
assert.equal(on('New Jersey').due, '2027-01-25');
assert.equal(on('Alabama', { served: 'December 19, 2026' }).fileBy, '2027-01-15'); // 1 月 18 日是马丁路德金日
assert.equal(on('Texas').due, '2027-01-11'); // 满 20 天是周日 1 月 10 日，下一个周一
assert.equal(on('Texas', { served: 'December 22, 2026' }).due, '2027-01-18'); // 满 20 天正好是周一：再下一个周一
assert.match(on('Texas').time, /10:00/);
assert.equal(on('Texas', { served: 'December 22, 2026' }).time, ''); // 那天是假日，退到周五，就不说上午十点
assert.equal(on('Connecticut', { returnDate: 'January 12, 2027' }).due, '2027-01-14');
assert.equal(on('Connecticut', { returnDate: 'January 12, 2027' }).what, 'appearance form');
assert.equal(on('Connecticut').due, null);

// 3) 传票上印的和一般规则并存：取最早的
assert.equal(on('New York', { printedDays: '30 days' }).due, '2027-01-10');
assert.equal(on('Florida', { printedDays: '5' }).due, '2026-12-26');
assert.equal(on('Florida', { printedDate: 'January 4, 2027' }).due, '2027-01-04');

// 4) 不知道就不编：下级法院、登报送达、没有传票
assert.equal(on('Florida', { court: 'lower' }).due, null);
assert.equal(on('Maryland', { court: 'lower' }).due, '2027-01-05');
assert.equal(on('Florida', { how: 'paper' }).due, null);
assert.equal(on('Florida', { papers: 'notice' }).due, null);
assert.equal(on('Florida', { served: 'last week' }).due, null);
assert.equal(on('Florida', { served: 'November 20, 2026' }).past, true);

// 5) 答辩状：只有本人说过的；没勾的事不出现；能单独切出来
const p = { state: 'Florida', papers: 'summons', court: 'main', how: 'home', served: 'December 14, 2026', courtName: 'Circuit Court', county: 'Orange County', caseNo: '26-1', plaintiff: 'Lake Grove HOA, Inc.', defendants: 'Minh Tran and Lan Tran', admit: '1, 2', deny: '5', unknown: '3', facts: ['fixed'], asks: ['dismiss', 'interpreter'], language: 'Vietnamese', story: 'We removed the stump in March 2026' };
const packet = answerPacket(p, today);
const paper = filePart(packet);
assert.match(paper, /^CIRCUIT COURT\nOrange County, Florida\n/);
assert.match(paper, /admit paragraphs: 1, 2\n/);
assert.match(paper, /Lake Grove HOA, Inc\.\n/);
assert.match(paper, /Vietnamese interpreter/);
assert.equal(paper.match(/, Defendant$/gm).length, 2);
assert.doesNotMatch(paper, /hearing before the fines|written notice|720|legal aid|PART|FretGone|unlawful|illegal/i);
assert.match(packet, /720\.3085/);
assert.doesNotMatch(answerPacket({ ...p, state: 'Georgia' }, today), /720\.|Florida/);
assert.match(answerPacket({ ...p, condo: true }, today), /718\.303\(3\)/);
assert.match(answerPacket({ ...p, deny: '2, 5' }, today), /Listed twice: 2\./);
assert.equal(filePart(answerPacket({ ...p, papers: 'notice' }, today)), '');
assert.deepEqual(defendantsOf('Minh Tran, Lan Tran and John Doe, Jr.'), ['Minh Tran', 'Lan Tran', 'John Doe, Jr.']);

// 6) 每个辖区都写得出来，什么都没填也一样；不带占位符，两种语言都有
for (const state of ANSWER_STATES) for (const papers of ['', 'summons', 'notice', 'unsure']) for (const condo of [false, true]) {
  const q = { state, papers, condo, court: 'main', served: 'December 21, 2026' };
  for (const text of [answerPacket(q, today), ...['zh', 'es'].map((l) => familyText(familyPage(l, q, today)))]) assert.doesNotMatch(text, /undefined|null|NaN|\[|\]|\.\.|—|Invalid/, `${state} ${papers}`);
}
assert.match(familyText(familyPage('zh', p, today)), /老年人专线/);
assert.match(familyText(familyPage('zh', p, today)), /2026年12月31日/);
assert.match(familyText(familyPage('es', p, today)), /31 de diciembre de 2026/);
for (const s of [...Object.keys(ANSWER_FORMS), ...Object.keys(LEGAL_AID)]) assert.ok(ANSWER_STATES.includes(s), s);

// 7) 提醒邮件认得出来
const m = answerStartMail('abc12345', '2026-12-31');
assert.ok(isAnswer(courtDateReference(m.subject)));
assert.deepEqual(command(m.body), { kind: 'date', date: '2026-12-31' });
console.log('answer lawsuit tests passed');
