import assert from 'node:assert/strict';
import { callBlocker } from './owner-call.mjs';
import { tidy } from './owner-words.mjs';
import { calledNotice, callDateProblem, selfCallNeed, selfCallRule, selfCallText } from './self-call.mjs';
import { resultLetter } from './election-votes.mjs';
import { MEETING_STATES } from './special-meeting-states.mjs';
import sweep from './law-sweeps/owners-call-meeting.mjs';

// 有条文的州和扫描记录一一对应。
for (const s of MEETING_STATES) {
  const has = Boolean(selfCallRule(s, 'hoa') || selfCallRule(s, 'condo'));
  assert.equal(has, Boolean(sweep.where[s].has), s);
  assert.ok(selfCallText(s).length > 80, s);
}

const p = { mode: 'meeting', state: 'California', kind: 'hoa', homes: 100, items: ['Repair the gate'], board_sent_on: '2027-01-01', stage: 'followup_sent', community: 'Oak Park' };
const ca = selfCallRule('California');
assert.match(callBlocker(p, ca, 9, '2027-01-15'), /20 days/);
assert.match(callBlocker(p, ca, 4, '2027-02-01'), /5 are needed/);
assert.equal(callBlocker(p, ca, 5, '2027-01-22'), null);
assert.match(callBlocker({ ...p, board_sent_on: null }, ca, 9, '2027-02-01'), /paste their email addresses/);
assert.match(callBlocker({ ...p, stage: 'meeting' }, ca, 9, '2027-02-01'), /set a meeting/);
// 协会法比例比非营利法高时按高的：科罗拉多 20% 而不是 10%。
assert.equal(selfCallNeed({ ...p, state: 'Colorado' }, selfCallRule('Colorado')), 20);
assert.equal(selfCallNeed({ ...p, state: 'Minnesota', homes: 1000 }, selfCallRule('Minnesota')), 200);
assert.equal(selfCallNeed({ ...p, state: 'Ohio', homes: 1000 }, selfCallRule('Ohio')), 25);
assert.equal(selfCallRule('Florida', 'condo'), null);
assert.equal(selfCallRule('Arizona'), null);
assert.match(selfCallText('Arizona'), /court/);
assert.match(selfCallText('Virgin Islands'), /not read|court/i);

assert.match(callDateProblem(ca, '2027-02-01', '2027-01-22', '2027-01-01'), /between 2027-02-05 and 2027-05-31/);
assert.equal(callDateProblem(ca, '2027-02-20', '2027-01-22', '2027-01-01'), null);
assert.match(callDateProblem(selfCallRule('Texas'), '2027-01-25', '2027-01-22'), /too soon/);

const notice = calledNotice(p, ca, [{ name: 'Ann', home: '1' }], { date: '2027-02-20', place: '7 PM, Clubhouse' });
for (const x of ['Repair the gate', '§7511(c)', '2027-02-20, 7 PM, Clubhouse', '- Ann, 1', '2027-01-01']) assert.ok(notice.includes(x), x);

// 模型认出来的东西要对得上原文。
assert.equal(tidy({ kind: 'vote_result', votes_for: 30, votes_against: 12 }, '30 for, 12 against').votes_for, 30);
assert.equal(tidy({ kind: 'vote_result', votes_for: 31, votes_against: 12 }, '30 for, 12 against').votes_for, undefined);
assert.equal(tidy({ kind: 'plan_meeting', date: 'next Friday' }, 'next Friday').date, undefined);
assert.equal(tidy({ kind: 'something' }, 'x'), null);

assert.match(resultLetter('abc123', { items: ['Repair the gate'], meeting_on: '2027-02-20' }, 30, 12).body, /For: 30\nAgainst: 12/);
console.log('owner call ok');

// 开会联名带进法院材料时，要法院办的是开会，不是会上要议的事。
const { handleInjunctiveMail, parseInjunctiveSubject } = await import('./injunctive-relief.mjs');
const out = [];
const rows = [{ reference: 'abcd1234', mode: 'meeting', items: ['Recall two directors'], homes_signed: 8, board_sent_on: '2027-01-01', stage: 'followup_sent' }];
const subject = 'Injunctive relief — Arizona [FG-IR-zzzz1111]';
assert.ok(parseInjunctiveSubject(subject), 'subject');
await handleInjunctiveMail({ ref: 'zzzz1111', subject, body: 'Earlier FretGone reference, like FG-SM-ab12cd34 (if any): FG-SM-abcd1234', sender: 'o@test.invalid' }, {
  db: (s) => Promise.resolve(/special_meeting_petition/.test(s.join('?')) ? rows : []), mailbox: 'contact@fretgone.com', sendPlain: async (_to, m) => out.push(m.body),
});
assert.match(out[0], /hold the special meeting the owners requested, to consider: Recall two directors/);
assert.match(out[0], /From your meeting petition \(FG-SM-abcd1234\)/);
console.log('court carry ok');

// 没有自召条文的州：特别会议走哪条法院路。
const { courtPetition, courtPetitionProblem, specialCourtRule } = await import('./meeting-court.mjs');
const { boardSilentEmail } = await import('./special-meeting.mjs');
assert.match(selfCallText('New Jersey'), /15A:5-3/);
for (const s of ['Oklahoma', 'Virginia']) assert.match(selfCallText(s), /or has a court order this meeting/);
const nc = specialCourtRule('North Carolina');
assert.match(courtPetitionProblem(nc, { delivered: '2027-01-01', signed: 8, homes: 40 }, '2027-01-31'), /after 2027-01-31/);
assert.match(courtPetitionProblem(nc, { delivered: '2027-01-01', signed: 3, homes: 40 }, '2027-03-01'), /10%/);
assert.equal(courtPetitionProblem(nc, { delivered: '2027-01-01', signed: 4, homes: 40 }, '2027-02-01'), null);
assert.match(courtPetition(nc, 'North Carolina', { items: ['Recall the president'] }), /55A-7-03[\s\S]*\[date delivered\][\s\S]*1\. Recall the president[\s\S]*attorneys' fees/);
const silent = boardSilentEmail('abcd1234', { state: 'Arizona', kind: 'hoa', mode: 'meeting', community: 'Oak HOA', organizer_name: 'Pat', board_sent_on: '2027-01-01', homes: 40, items: ['Repair the gate'] }, 12).body;
assert.match(silent, /File it only after 2027-01-31[\s\S]*APPLICATION TO ORDER A SPECIAL MEETING[\s\S]*12 of 40 homes/);
console.log('court petition ok');
