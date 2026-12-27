import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { ELECTION_VOTE_RULES, electionMethod, electionRule, needsFreshProxies, proxiesDue, quorumOf, splitElectionRule } from './proxy-rules.mjs';
import { declarationLines, electionInvitation, electionSignBody, electionStatus, homesIn, neighborAck, neighborDue, openingEmail, organizerDue, organizerMail, parseElectionBody, planOf, proxyForm, readDate, tally } from './election-votes.mjs';
import { handleSpecialMeetingMail, parseSpecialMeetingSubject, specialMeetingClock } from './special-meeting.mjs';
import { MEETING_STATES } from './special-meeting-states.mjs';
import { loadSignedForms } from './signed-forms.mjs';

// 规则表：56 个辖区都有；有数字就有出处；不许委托投票的有一句说明。
assert.deepEqual(Object.keys(ELECTION_VOTE_RULES).sort(), [...MEETING_STATES].sort());
for (const s of MEETING_STATES) for (const k of ['hoa', 'condo']) {
  const r = electionRule(s, k);
  assert.ok(r.unread || r.cite, `${s} ${k}`);
  if (r.quorum) assert.match(r.quorum.cite, /§/, s);
  if (r.vote === 'ballot') assert.ok(r.ballotNote, s);
}
const fl = { state: 'Florida', kind: 'hoa', homes: 200, items: ['Pat Lee'], community: 'Palm Bay HOA', organizer_name: 'Pat Lee', meeting_on: '2027-02-10', meeting_place: '7 PM, Clubhouse' };
assert.equal(quorumOf(fl).homes, 60);
assert.equal(quorumOf({ ...fl, bylaws_pct: 20 }).homes, 40);
assert.equal(quorumOf({ ...fl, bylaws_pct: 50 }).homes, 60, '佛州 HOA 章程只能更低');
assert.equal(quorumOf({ ...fl, kind: 'condo', bylaws_pct: 50 }).homes, 40, '佛州公寓 20% 是法定的');
assert.equal(quorumOf({ state: 'Michigan', homes: 100 }).homes, 51);
assert.equal(quorumOf({ state: 'Oklahoma', homes: 90 }).homes, 30);
assert.equal(quorumOf({ state: 'Virginia', kind: 'condo', homes: 90 }).homes, 31);
assert.equal(quorumOf({ state: 'Texas', homes: null }).homes, null);
assert.equal(electionMethod(fl).by, 'proxy');
for (const [state, kind] of [['Florida', 'condo'], ['Arizona', 'hoa'], ['California', 'hoa'], ['Nevada', 'condo'], ['Illinois', 'hoa']]) assert.equal(electionMethod({ state, kind, proxies_ok: true }).by, 'ballot', state);
assert.deepEqual(electionMethod({ state: 'Ohio' }), { by: 'ballot', ask: true, law: false });
assert.equal(electionMethod({ state: 'Ohio', proxies_ok: true }).by, 'proxy');
assert.equal(electionMethod({ ...fl, proxies_ok: false }).by, 'ballot');
assert.equal(splitElectionRule('Florida'), true);
assert.equal(splitElectionRule('Texas'), true);
assert.equal(splitElectionRule('California'), false);
assert.equal(proxiesDue(fl), '2027-02-09');
assert.equal(proxiesDue({ ...fl, state: 'Hawaii' }), '2027-02-06');
assert.equal(needsFreshProxies(fl, '2027-03-15'), false);
assert.equal(needsFreshProxies(fl, '2027-06-15'), true, '佛州 90 天');
assert.equal(needsFreshProxies({ ...fl, state: 'Kansas' }, '2027-03-15'), true);

// 日期
assert.equal(readDate('January 15, 2027', '2026-12-23'), '2027-01-15');
assert.equal(readDate('Thursday, Jan 7', '2026-12-23'), '2027-01-07');
assert.equal(readDate('1/15', '2026-12-23'), '2027-01-15');
assert.equal(readDate('2027-01-15, 7 PM', '2026-12-23'), '2027-01-15');
assert.equal(readDate('soon', '2026-12-23'), null);

assert.deepEqual(parseSpecialMeetingSubject('Board election votes — Florida HOA [FG-SM-ab12cd34]'), { state: 'Florida', kind: 'hoa', mode: 'election' });
const body = ['Hello FretGone,', '', 'Community name: Palm Bay HOA', 'Number of homes (units or lots): 200', 'Candidates (one per line):', '- Pat Lee', '- Sam Ruiz', '',
  'Meeting date (if set): February 10, 2027', 'Meeting time and place: 7 PM, Clubhouse', 'Last day to sign up as a candidate (if you know): ', 'Who will carry signed proxies to the meeting: Pat Lee',
  'Percentage your bylaws require for a meeting to count (if you know): 20%', '', 'Your name: Pat Lee', 'Your home (address or unit): 12 Oak Lane'].join('\n');
const parsed = parseElectionBody(body, '2026-12-23');
assert.deepEqual([parsed.community, parsed.homes, parsed.items, parsed.meeting_on, parsed.meeting_place, parsed.deadline, parsed.proxy_holder, parsed.bylaws_pct, parsed.name], ['Palm Bay HOA', 200, ['Pat Lee', 'Sam Ruiz'], '2027-02-10', '7 PM, Clubhouse', null, 'Pat Lee', 20, 'Pat Lee']);
assert.deepEqual(homesIn('PROXY Unit 4B, 12 Oak Lane and Unit 7', 'prox(?:y|ie)'), ['Unit 4B', '12 Oak Lane', 'Unit 7']);
assert.deepEqual(homesIn('Proxies:\nUnit 4B\n12 Oak Lane, Unit 3\n\nThanks', 'prox(?:y|ie)'), ['Unit 4B', '12 Oak Lane, Unit 3']);
assert.equal(planOf('I will sign a proxy'), 'proxy');
assert.equal(planOf('I will come to the meeting'), 'come');

// 计数：答应了不算在手；同一户两个人只算一次。
const who = [
  { home: '1', home_key: '1', plan: 'come', name: 'A' }, { home: '2', home_key: '2', plan: 'proxy', name: 'B' },
  { home: '3', home_key: '3', plan: 'proxy', proxy_on: '2027-01-01', name: 'C' }, { home: '3', home_key: '3', plan: 'come', name: 'D' },
];
const t = tally(fl, who);
assert.deepEqual([t.inHand.length, t.coming.length, t.promised.length, t.sure, t.need, t.enough], [1, 1, 1, 2, 60, false]);
assert.match(electionStatus('ab12cd34', fl, who).body, /Signed proxies in hand: 1[\s\S]*Promised to give a signed proxy, not done yet: 1[\s\S]*58 to go/);

// 委托票：各州要求写的都在；不能用的州不给。
const form = proxyForm(fl).lines.join('\n');
assert.match(form, /Meeting date: 2027-02-10[\s\S]*Time and place: 7 PM, Clubhouse[\s\S]*I appoint Pat Lee[\s\S]*Someone else[\s\S]*ends no later than 90 days after the first date of the meeting[\s\S]*Date signed/);
assert.equal(proxyForm({ ...fl, kind: 'condo' }), null);
assert.equal(proxyForm({ ...fl, state: 'New Hampshire', kind: 'condo' }), null);
assert.match(proxyForm({ ...fl, state: 'Indiana' }).lines.join('\n'), /penalties for perjury/);
assert.match(proxyForm({ ...fl, state: 'District of Columbia', kind: 'condo' }).lines.join('\n'), /Witness signature/);
assert.match(proxyForm({ ...fl, state: 'New Jersey' }).lines.join('\n'), /voluntary/);
const md = proxyForm({ ...fl, state: 'Maryland', kind: 'condo' }).lines.join('\n');
assert.doesNotMatch(md, /The person I named decides/);
assert.match(md, /does not vote for directors/);

// 信：不留方括号，邮件不等于委托票，没有邮箱。
for (const s of MEETING_STATES) for (const kind of ['hoa', 'condo']) for (const over of [{}, { meeting_on: null, homes: null, items: [], community: null, organizer_name: null, meeting_place: null }]) {
  const p = { ...fl, name: 'Pat Lee', home: '12 Oak Lane', state: s, kind, ...over };
  const by = electionMethod(p).by;
  const mails = [openingEmail('ab12cd34', p), neighborAck('ab12cd34', p, by), neighborAck('ab12cd34', p, 'come'), electionStatus('ab12cd34', p, who),
    ...['candidate:x', 'confirm:x', ...(p.meeting_on ? ['count:x', 'tomorrow:x', 'after:x'] : [])].map((k) => organizerMail('ab12cd34', { ...p, deadline: '2027-01-02', board_sent_on: '2027-01-01' }, k, who))];
  for (const m of mails) {
    assert.doesNotMatch(m.body, /\[|undefined|null|NaN/, `${s} ${kind}`);
    assert.doesNotMatch(m.body, /\n\n\n/, `${s} ${kind}: ${m.body}`);
  }
  assert.match(mails[1].body, /^This email is not a (proxy|vote)/);
  if (by === 'ballot') assert.doesNotMatch(mails[1].body, /\/proxy/);
}
assert.match(electionInvitation('ab12cd34', fl), /You can vote for anyone/);
assert.match(electionSignBody('proxy'), /My plan: I will sign a proxy\n\nThis email is not a proxy/);
assert.match(declarationLines(fl, 'Pat Lee', '12 Oak Lane').join('\n'), /I, Pat Lee, of 12 Oak Lane, am an owner and I am a candidate[\s\S]*720\.306\(9\)\(a\)/);
assert.doesNotMatch(declarationLines({ ...fl, kind: 'condo' }, 'Pat Lee').join('\n'), /720/);

// 几时催
assert.deepEqual(organizerDue(fl, '2027-02-05'), []);
assert.deepEqual(organizerDue(fl, '2027-02-06'), ['count:2027-02-10']);
assert.deepEqual(organizerDue(fl, '2027-02-09'), ['count:2027-02-10', 'tomorrow:2027-02-10']);
assert.deepEqual(organizerDue(fl, '2027-02-11'), ['after:2027-02-10']);
assert.equal(neighborDue(fl, { plan: 'proxy' }, '2027-02-04'), false);
assert.equal(neighborDue(fl, { plan: 'proxy' }, '2027-02-05'), true);
assert.equal(neighborDue(fl, { plan: 'proxy', proxy_on: '2027-02-01' }, '2027-02-05'), false);
assert.equal(neighborDue(fl, { plan: 'proxy', reminded_for: '2027-02-10' }, '2027-02-06'), false);
assert.equal(neighborDue(fl, { plan: 'come' }, '2027-02-08'), false);
assert.equal(neighborDue(fl, { plan: 'come' }, '2027-02-09'), true);
assert.equal(neighborDue({ ...fl, kind: 'condo' }, { plan: 'ballot' }, '2027-01-31'), true);

// 附件：看文件开头，不信名字；小图是签名档，跳过。
const b64 = (b) => b.toString('base64url');
const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(500)]);
const jpg = (n) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(n)]);
const files = await loadSignedForms([
  { mimeType: 'application/pdf', inlineData: b64(pdf) }, { mimeType: 'image/jpeg', inlineData: b64(jpg(3000)) }, { mimeType: 'image/jpeg', attachmentId: 'x' }, { mimeType: 'image/png', inlineData: b64(Buffer.from('<html>')) }, { mimeType: 'text/html', inlineData: 'aa' },
], async () => b64(jpg(30000)));
assert.deepEqual(files.map((f) => f.filename), ['signed-proxy-1.pdf', 'signed-proxy-2.jpg']);

// 整条流程，真的 Postgres（只连本机：ELECTION_TEST_DB=postgres://…@localhost/…）。平时不设就跳过。
const url = process.env.ELECTION_TEST_DB;
if (url) {
  assert.match(new URL(url).hostname, /^(localhost|127\.0\.0\.1)$/);
  const { default: postgres } = await import('postgres');
  const db = postgres(url, { max: 1, onnotice: () => {} });
  await db.unsafe('drop schema if exists fretgone cascade; create schema fretgone; create table fretgone.funnel_event (flow text, step text, ref text, detail text, created_at timestamptz default clock_timestamp())');
  for (const f of ['fretgone-special-meeting', 'fretgone-joint-letter', 'fretgone-election-votes']) await db.unsafe(readFileSync(new URL(`../../lib/db/migrations/manual/${f}.sql`, import.meta.url), 'utf8'));
  const sent = [];
  const sendPlain = async (to, m) => { sent.push({ to, ...m }); };
  const today = fineToday();
  const on = addDays(today, 5);
  const ref = 'ab12cd34';
  const mailIn = (sender, text, subject = 'Re: x [FG-SM-ab12cd34]', signedFiles = async () => []) => handleSpecialMeetingMail({ ref, subject, body: text, sender }, { db, sendPlain, replyText: (b) => b, mailbox: 'contact@fretgone.com', signedFiles });
  const last = (to) => sent.filter((m) => m.to === to).at(-1);
  await mailIn('pat@example.com', body.replace('February 10, 2027', on).replace(': 200', ': 15').replace('20%', ''), 'Board election votes — Florida HOA [FG-SM-ab12cd34]');
  assert.match(last('pat@example.com').body, /With 15 homes, that is 5 homes/);
  const sign = (n, home, plan) => mailIn(`n${n}@example.com`, `Name: Neighbor ${n}\nHome (address or unit): ${home}\nMy plan: ${plan}`, 'Vote: board election [FG-SM-ab12cd34]');
  await sign(1, 'Unit 1', 'I will sign a proxy');
  assert.match(last('n1@example.com').body, /not a proxy[\s\S]*petition\/ab12cd34\/proxy/);
  await sign(2, 'Unit 2', 'I will sign a proxy');
  await sign(3, 'Unit 3', 'I will come to the meeting');
  // 照片：转给发起人核对，不自动计数。
  await mailIn('n1@example.com', 'Here it is', 'Re: x [FG-SM-ab12cd34]', async () => [{ filename: 'signed-proxy-1.pdf', contentType: 'application/pdf', bytes: pdf }]);
  assert.equal(last('pat@example.com').attachments.length, 1);
  assert.doesNotMatch(last('pat@example.com').body, /n1@example/);
  await mailIn('pat@example.com', 'STATUS');
  assert.match(last('pat@example.com').body, /in hand: 0[\s\S]*in person: 2[\s\S]*not done yet: 2[\s\S]*3 to go/);
  await mailIn('pat@example.com', 'PROXY Unit 1\n#2\nUnit 9');
  assert.match(last('pat@example.com').body, /You have reached the number of homes needed\.[\s\S]*in hand: 3/);
  assert.equal(sent.filter((m) => /You have reached/.test(m.body)).length, 1);
  await mailIn('pat@example.com', 'UNDO Unit 9');
  assert.match(last('pat@example.com').body, /in hand: 2/);
  // 时钟：答应亲自来的前一天才催；发起人这时收计数。每封只发一次。
  let before = sent.length;
  await specialMeetingClock({ sql: db, sendPlain });
  const once = sent.length;
  await specialMeetingClock({ sql: db, sendPlain });
  assert.equal(sent.length, once);
  assert.ok(once >= before);
  // 人数不够，改期 30 多天：每位邻居都收到新日期；佛州的委托票还算。
  before = sent.length;
  await mailIn('pat@example.com', `MEETING ${addDays(on, 31)}, 11 AM, Pool`);
  assert.match(last('pat@example.com').body, /Proxies already signed stay in your count[\s\S]*in hand: 2/);
  await specialMeetingClock({ sql: db, sendPlain });
  for (const n of [1, 2, 3]) assert.ok(sent.slice(before).some((m) => m.to === `n${n}@example.com` && /11 AM, Pool/.test(m.body)), `n${n}`);
  assert.equal(sent.some((m) => m.to.startsWith('paper:')), false);
  // 章程不许委托票：切到选票，计数清零重来。
  await mailIn('pat@example.com', 'PROXIES NO');
  assert.match(last('pat@example.com').body, /Ballots mailed: 0/);
  await mailIn('n1@example.com', 'MAILED');
  await mailIn('pat@example.com', 'STATUS');
  assert.match(last('pat@example.com').body, /Ballots mailed: 1/);
  // 报名：只替发起人本人送。
  await mailIn('pat@example.com', 'SEND board@example.com');
  assert.match(last('board@example.com').body, /I, Pat Lee, of 12 Oak Lane, am an owner/);
  assert.doesNotMatch(last('board@example.com').body, /Sam Ruiz/);
  await mailIn('n2@example.com', 'WITHDRAW');
  assert.equal((await db`select 1 from fretgone.special_meeting_signature where email='n2@example.com'`).length, 0);
  await mailIn('pat@example.com', 'DONE');
  before = sent.length;
  await mailIn('n1@example.com', 'MAILED');
  await specialMeetingClock({ sql: db, sendPlain });
  assert.equal(sent.length, before);
  // 联名请愿这条老流程不受影响。
  await handleSpecialMeetingMail({ ref: 'zz12cd34', subject: 'Joint letter to the board — Texas HOA [FG-SM-zz12cd34]', body: 'Community name: X\nWhat we ask the board:\n- Fix it\n\nYour name: Ann\nYour home: 5', sender: 'ann@example.com' }, { db, sendPlain, replyText: (b) => b, mailbox: 'contact@fretgone.com' });
  assert.match(last('ann@example.com').body, /joint letter has no legal minimum/);
  await db.end();
  console.log('election-votes database flow passed');
}
console.log('election-votes tests passed');
