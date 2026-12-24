import assert from 'node:assert/strict';
import { countdown, revocationForm } from './proposal-vote.mjs';
import { electionInvitation, neighborAck, neighborDue, neighborUpdate, openingEmail, organizerDue, organizerMail, proxyForm, electionStatus, parseElectionBody } from './election-votes.mjs';
import { electionMethod } from './proxy-rules.mjs';
import { parseSpecialMeetingSubject } from './special-meeting.mjs';

// r/HOA v3nv81：俄勒冈，会费翻倍，投票在工作日。
const p = { mode: 'vote', state: 'Oregon', kind: 'hoa', community: 'Creekside HOA', items: ['Double the monthly dues and add a 1% transfer fee'], organizer_name: 'Ana Ruiz', meeting_on: '2027-01-28', meeting_place: '2 PM, Clubhouse', homes: 120 };
assert.deepEqual(parseSpecialMeetingSubject('Owner vote — Oregon HOA [FG-SM-ab12cd34]'), { state: 'Oregon', kind: 'hoa', mode: 'vote' });
assert.equal(parseElectionBody('Proposal being voted on (one line): Double the dues\n', '2026-12-24').proposal, 'Double the dues');
assert.equal(electionMethod(p).by, 'proxy');
assert.deepEqual(electionMethod({ ...p, state: 'Texas' }), { by: 'ballot', ask: true, law: false }, '没按提案表决读过的州先问');
assert.equal(electionMethod({ ...p, state: 'Texas', proxies_ok: true }).by, 'proxy');
assert.equal(electionMethod({ ...p, state: 'California', proxies_ok: true }).by, 'ballot');
assert.equal(electionMethod({ ...p, state: 'New York', kind: 'condo' }).ask, true, '纽约公寓不套非营利公司法');

const plan = countdown(p, '2026-12-24').join('\n');
assert.match(plan, /By 2027-01-18: every home/);
assert.match(plan, /By 2027-01-23: we remind/);
assert.match(plan, /By 2027-01-27: signed proxies/);
assert.match(countdown({ ...p, meeting_on: '2026-12-28' }, '2026-12-24').join('\n'), /Today: every home/);

const opening = openingEmail('ab12cd34', { ...p, name: 'Ana Ruiz', home: 'Unit 3' }).body;
assert.match(opening, /ORS §94\.660/);
assert.match(opening, /may not require its own proxy form/);
assert.match(opening, /how many votes this needs/);
assert.match(opening, /\/revoke/);
assert.doesNotMatch(opening, /candidate|election|director/i);
const form = proxyForm(p).lines.join('\n');
assert.match(form, /\[  \] For\n {4}\[  \] Against/);
assert.doesNotMatch(form, /director|election/i);
assert.match(revocationForm(p).lines.join('\n'), /actual notice to the person presiding/);
assert.doesNotMatch(revocationForm({ ...p, state: 'Texas' }).lines.join('\n'), /§/);
assert.match(revocationForm({ ...p, state: 'New York' }).lines.join('\n'), /N-PCL §609/);

const who = [{ home: 'Unit 4', home_key: 'unit4', plan: 'proxy', name: 'Lee' }];
const all = [
  electionInvitation('ab12cd34', p), neighborAck('ab12cd34', p, 'proxy').body, neighborAck('ab12cd34', p, 'come').body,
  neighborUpdate('ab12cd34', p, { plan: 'proxy' }).body, electionStatus('ab12cd34', p, who).body,
  ...['count', 'tomorrow', 'after'].map((k) => organizerMail('ab12cd34', p, `${k}:2027-01-28`, who).body),
].join('\n');
assert.doesNotMatch(all, /candidate|election|director|undefined|null/i);
assert.match(electionStatus('ab12cd34', p, who).subject, /^Vote count: 0 homes/, '对提案投票不拿开会人数当目标');
assert.deepEqual(organizerDue(p, '2027-01-27'), ['count:2027-01-28', 'tomorrow:2027-01-28']);
assert.equal(neighborDue(p, { plan: 'proxy' }, '2027-01-23'), true);
console.log('proposal-vote ok');
