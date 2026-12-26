import assert from 'node:assert/strict';
import { autoReplyHeader, cleanSubject, escalationClock, escalationReference, fromOtherSide, handleEscalationMail, mailtoHref, parseSentLetter, reminderEmail, secondLetter } from './escalation.mjs';

// 标签和主题
assert.equal(escalationReference('Request for the reason [FG-ES-abc12345]'), 'abc12345');
assert.equal(escalationReference('Re: Fwd: Request [fg-es-ABC12345]'), 'abc12345');
assert.equal(escalationReference('no tag here'), null);
assert.equal(cleanSubject('Fwd: Request for the reason [FG-ES-abc12345]'), 'Request for the reason');

// 业主发出的信：收信人去掉发件人和我们；引用部分去掉
const body = `Dear Board,\n\nI am writing about the fence denial. Please give me the reason in writing and a review.\n\nPlease reply in writing.\n\nAna\n\nOn Mon, Dec 1, 2026 at 9:00 AM Someone wrote:\n> old text`;
const sent = parseSentLetter({ subject: 'Fence request [FG-ES-abc12345]', body, sender: 'ana@example.com', recipients: ['board@oak.org', 'ana@example.com', 'contact@fretgone.com', 'Mgr <mgr@oak.org>'] });
assert.deepEqual(sent.to, ['board@oak.org', 'mgr@oak.org']);
assert.equal(sent.subject, 'Fence request');
assert.ok(sent.letter.endsWith('Ana'));
assert.ok(!sent.letter.includes('old text'));
// 转发的信：收件人从 To: 行取
const fwd = parseSentLetter({ subject: 'Fwd: Fence request [FG-ES-abc12345]', body: 'Dear Board,\n\nPlease give me the reason in writing for the denial of my fence request.\n\nTo: board@oak.org', sender: 'ana@example.com', recipients: ['contact@fretgone.com'] });
assert.deepEqual(fwd.to, ['board@oak.org']);

// 第二封：引用原文、7 天、不回就请求排议程并抄送每位董事；不引法条、不威胁诉讼
const second = secondLetter({ letter: 'Dear Board,\nPlease explain.', sentOn: '2026-12-01', subject: 'Fence request', today: '2026-12-15' });
assert.match(second, /On December 1, 2026 I wrote to you about the matter below \(Fence request\)\. I have not received a written reply\./);
assert.match(second, /Please reply in writing by December 22, 2026\./);
assert.match(second, /placed on the agenda of the next open board meeting/);
assert.match(second, /send this correspondence to each director/);
assert.match(second, /^> Dear Board,$/m);
assert.doesNotMatch(second, /§|lawsuit|sue|attorney|legal action/i);

// 链接：收件人、抄送、主题、正文都进去
const href = mailtoHref({ to: ['board@oak.org'], subject: 'Second request [FG-ES-abc12345]', body: 'hi' });
assert.ok(href.startsWith('mailto:board@oak.org?cc=contact%40fretgone.com&subject='));

// 假数据库：按语句里的关键字走
function fakeDb() {
  const cases = []; const events = []; const replies = []; const noted = []; const taps = []; const asked = [];
  const db = async (strings, ...values) => {
    const q = strings.join('?').replace(/\s+/g, ' ');
    if (/step='reply_ai'/.test(q) && /^select/.test(q)) return asked.filter((r) => r.ref === values[0]).map((r) => ({ detail: r.detail }));
    if (/'reply_ai'/.test(q)) { asked.push({ ref: values[0], detail: values[1] }); return []; }
    if (/^select 1 as seen/.test(q)) return replies.some((r) => r.ref === values[0] && r.detail === values[1]) ? [{ seen: 1 }] : [];
    if (/^select reference, owner_email, stage/.test(q)) return cases.filter((c) => c.reference === values[0]).map((c) => ({ reference: c.reference, owner_email: c.owner_email, stage: c.stage, recipients: c.recipients, subject: c.subject, letter: c.letter }));
    if (/^insert into fretgone.escalation_case/.test(q)) {
      const [reference, owner_email, recipients, subject, letter, sent_on, follow_due] = values;
      if (cases.some((c) => c.reference === reference)) return [];
      cases.push({ reference, owner_email, recipients, subject, letter, sent_on, follow_due, stage: 'waiting' });
      return [{ reference }];
    }
    if (/^update fretgone.escalation_case set stage='closed'/.test(q)) { cases.find((c) => c.reference === values[0]).stage = 'closed'; return []; }
    if (/^update fretgone.escalation_case set stage='waiting'/.test(q)) { const c = cases.find((c) => c.reference === values[1]); c.stage = 'waiting'; c.follow_due = values[0]; return []; }
    if (/^update fretgone.escalation_case set stage='reminded'/.test(q)) {
      const today = values[0];
      const due = cases.filter((c) => c.stage === 'waiting' && c.follow_due <= today);
      due.forEach((c) => { c.stage = 'reminded'; });
      return due.map((c) => ({ ...c }));
    }
    if (/^select detail from fretgone.funnel_event/.test(q)) return events.filter((e) => e[0] === values[0] && e.length === 2).slice(-1).map((e) => ({ detail: e[1] }));
    if (/^insert into fretgone.funnel_event/.test(q)) { if (/'reply'/.test(q)) replies.push({ ref: values[0], detail: values[1] }); else events.push(values); return /returning id/.test(q) ? [{ id: 7 }] : []; }
    if (/^insert into fretgone.case_event/.test(q)) { noted.push({ event: values[0], ref: values[1], facts: values[2], conversation: values[3] }); return []; }
    if (/^select vid from fretgone.funnel_event where flow='letter_ref'.*order by id limit 1/.test(q)) return taps.filter((t) => t.ref === values[0]).slice(0, 1);
    throw new Error('unexpected query: ' + q);
  };
  db.array = (x) => x;
  return { db, cases, events, noted, taps, asked };
}

/* 对方回信到了：和到期走同一条路。只认收信人本人、非自动回复、发信域名核验过的；同一回信人一次，自动回复不占这一次。 */
async function replies() {
  const x = fakeDb();
  const mails = [];
  const send = async (to, m) => { mails.push(m.subject); };
  const base = { db: x.db, send, subject: 'Fence request [FG-ES-rep12345]', today: '2026-12-01' };
  await handleEscalationMail({ ...base, body, sender: 'ana@example.com', recipients: ['board@oak.org', 'contact@fretgone.com'] });
  x.taps.push({ ref: 'rep12345', vid: 'vid-1' });
  const stepped = [];
  const answer = (sender, text, signed = true) => handleEscalationMail({ ...base, body: text, sender, recipients: ['ana@example.com', 'contact@fretgone.com'], signed, step: (due) => stepped.push(due) });
  const rows = () => x.events.filter((e) => e[0] === 'web:vid-1');
  await answer('neighbor@elsewhere.org', 'I agree with her.');
  await answer('board@oak.org', 'I am out of the office until Monday.');
  await answer('board@oak.org', 'The board denies your request.', false);
  assert.equal(stepped.length, 0);
  await answer('board@oak.org', 'The board denies your request.\n\nOn Mon, Dec 1, 2026 Ana wrote:\n> Dear Board,');
  assert.deepEqual(stepped, [{ vid: 'vid-1', id: 7 }]);
  const detail = JSON.parse(rows()[0][1]);
  assert.equal(detail.case, 'rep12345');
  assert.equal(detail.reply, 'board@oak.org wrote:\nThe board denies your request.');
  assert.match(detail.letter, /fence denial/);
  // 第二封不一样的回信照样接（2026-12-26：董事会第二次说哪天开会，我们一声没吭）；同一封重投不接两遍；一人最多 8 封。
  await answer('board@oak.org', 'The meeting is January 14 at 7 pm.');
  assert.equal(stepped.length, 2);
  assert.equal(JSON.parse(rows()[1][1]).reply, 'board@oak.org wrote:\nThe meeting is January 14 at 7 pm.');
  await answer('board@oak.org', 'The meeting is  January 14 at 7 pm.');
  assert.equal(stepped.length, 2);
  for (let i = 0; i < 12; i++) await answer('board@oak.org', `Point number ${i} of ours.`);
  assert.equal(stepped.length, 8);
  stepped.length = 1;
  // AI 接手了的，不再另发那封固定的；没接手的（发信域名核验不过）照发。
  const y = fakeDb(), sent = [];
  y.cases.push({ reference: 'rep12345', owner_email: 'ana@example.com', recipients: ['board@oak.org'], subject: 's', letter: 'l', stage: 'waiting' });
  y.taps.push({ ref: 'rep12345', vid: 'vid-1' });
  const once = (signed) => handleEscalationMail({ ...base, db: y.db, send: async (to, m) => { sent.push(m.subject); }, body: 'The board denies it.', sender: 'board@oak.org', recipients: [], signed, step: () => {} });
  await once(true);
  assert.deepEqual(sent, []);
  assert.ok(mails.some((m) => /replied to your letter/.test(m)));
  const off = fakeDb();
  off.cases.push({ reference: 'rep12345', owner_email: 'ana@example.com', recipients: ['board@oak.org'], subject: 's', letter: 'l', stage: 'waiting' });
  off.taps.push({ ref: 'rep12345', vid: 'vid-1' });
  process.env.FRETGONE_REPLY_LIVE = '0';
  await handleEscalationMail({ ...base, db: off.db, body: 'No.', sender: 'board@oak.org', recipients: [], signed: true, step: (due) => stepped.push(due) });
  delete process.env.FRETGONE_REPLY_LIVE;
  assert.equal(stepped.length, 1);
}

// 同一家公司的同事回信也算对方；公共邮箱不算；信头标了自动回复的什么都不做。
async function colleagues() {
  assert.ok(fromOtherSide('kim@oak.org', ['board@oak.org'], 'ana@example.com'));
  assert.ok(!fromOtherSide('kim@gmail.com', ['board@gmail.com'], 'ana@example.com'));
  assert.ok(!fromOtherSide('kim@yahoo.co.uk', ['board@yahoo.co.uk'], 'ana@example.com'));
  assert.ok(!fromOtherSide('kim@agentmail.to', ['board@agentmail.to'], 'ana@example.com'));
  assert.ok(!fromOtherSide('kim@oak.org', ['board@oak.org'], 'ana@oak.org'));
  assert.ok(!fromOtherSide('kim@other.org', ['board@oak.org'], 'ana@example.com'));
  const x = fakeDb(), sent = [], stepped = [];
  x.cases.push({ reference: 'rep12345', owner_email: 'ana@example.com', recipients: ['board@oak.org'], subject: 's', letter: 'l', stage: 'waiting' });
  x.taps.push({ ref: 'rep12345', vid: 'vid-1' });
  const mail = (extra) => handleEscalationMail({ db: x.db, send: async (to, m) => { sent.push(m.subject); }, subject: 'Re: x [FG-ES-rep12345]', sender: 'kim@oak.org', recipients: [], signed: true, today: '2026-12-02', step: (due) => stepped.push(due), ...extra });
  await mail({ body: 'We received it.', auto: true });
  assert.equal(stepped.length + sent.length, 0);
  assert.ok(!x.events.some((e) => e.includes('kim@oak.org')), '自动回复不占第一次');
  await mail({ body: 'We will meet on Friday.', from: '"Kim Lee" <kim@oak.org>' });
  assert.equal(stepped.length, 1);
  assert.equal(JSON.parse(x.events.find((e) => e[0] === 'web:vid-1')[1]).reply, 'Kim Lee (kim@oak.org) wrote:\nWe will meet on Friday.');
  assert.equal(sent.length, 0);
}

// 信头：邮件组转来的是真回信，写明自动回复的不是。
for (const [h, want] of [[{ 'list-id': '<board.oak.org>' }, false], [{ precedence: 'list' }, false], [{ 'auto-submitted': 'no' }, false], [{ 'auto-submitted': 'auto-replied' }, true], [{ 'x-autoreply': 'yes' }, true], [{ precedence: 'bulk' }, true], [{ precedence: 'junk' }, true], [{ precedence: 'auto_reply' }, true]]) {
  assert.equal(autoReplyHeader(new Map(Object.entries(h))), want, JSON.stringify(h));
}

async function main() {
  await replies();
  await colleagues();
  const { db, cases, events, noted } = fakeDb();
  const mails = [];
  const send = async (to, mail) => { mails.push({ to, ...mail }); };
  const mail = { db, send, subject: 'Fence request [FG-ES-abc12345]', body, sender: 'ana@example.com', recipients: ['board@oak.org', 'contact@fretgone.com'], today: '2026-12-01' };

  // 业主发出信：记个案、回一句话、14 天后
  assert.equal(await handleEscalationMail(mail), true);
  assert.equal(cases.length, 1);
  assert.equal(cases[0].follow_due, '2026-12-15');
  assert.deepEqual(cases[0].recipients, ['board@oak.org']);
  assert.equal(mails.length, 1);
  assert.equal(mails[0].to, 'ana@example.com');
  assert.match(mails[0].body, /We never send anything to the board for you/);
  assert.match(mails[0].body, /December 15, 2026/);
  // 核验过发件邮箱的立案信：把点出它的浏览器和邮箱记成同一个人；没核验的不记
  for (const signed of [true, false]) {
    const f = fakeDb(); const bound = [];
    const spy = async (s, ...v) => (s[0].startsWith('select vid') ? [{ vid: 'abc12345' }] : s[0].startsWith('insert into fretgone.binding') ? (bound.push(v), []) : f.db(s, ...v));
    spy.array = f.db.array;
    await handleEscalationMail({ ...mail, db: spy, send: async () => {}, signed });
    assert.deepEqual(bound, signed ? [['email:ana@example.com', 'web:abc12345', 'case_mail']] : []);
  }
  // 同一封信再来一次（重复投递）：不重复记、不重复回
  await handleEscalationMail(mail);
  assert.equal(cases.length, 1);
  assert.equal(mails.length, 1);
  // 不是业主自己的信（发件人是我们）和没标签的不处理
  assert.equal(await handleEscalationMail({ ...mail, sender: 'contact@fretgone.com' }), false);
  assert.equal(await handleEscalationMail({ ...mail, subject: 'hello' }), false);
  // 太短的不记
  const s2 = fakeDb();
  assert.equal(await handleEscalationMail({ ...mail, db: s2.db, body: 'hi' }), true);
  assert.equal(s2.cases.length, 0);

  // 时钟：没到期不发；到期发一次；再跑不重复
  assert.equal(await escalationClock({ db, send, today: '2026-12-14' }), 0);
  assert.equal(await escalationClock({ db, send, today: '2026-12-15' }), 1);
  assert.equal(mails.length, 2);
  assert.equal(mails[1].to, 'ana@example.com');
  assert.match(mails[1].subject, /14 days have passed/);
  assert.match(mails[1].body, /mailto:board@oak\.org\?cc=contact%40fretgone\.com/);
  assert.match(mails[1].body, /Please reply in writing by December 22, 2026\./);
  assert.match(mails[1].body, /^> Dear Board,$/m);
  assert.equal(await escalationClock({ db, send, today: '2026-12-30' }), 0);
  assert.equal(mails.length, 2);
  assert.equal(cases[0].stage, 'reminded');
  // 到期记一条真事，带谁、哪天寄的、有没有人回过
  assert.deepEqual(noted.map((n) => [n.event, n.ref, n.facts.sent_on, n.facts.replied]), [['follow_due', 'abc12345', '2026-12-01', false]]);
  // 没点过链接的认不出对话；点过的填浏览器号，多次点击取最早那次（案号印在标题上，后来的不算）
  assert.equal(noted[0].conversation, null);
  const tapped = fakeDb();
  tapped.taps.push({ ref: 'abc12345', vid: 'vid-owner-1' }, { ref: 'abc12345', vid: 'vid-later-2' });
  await handleEscalationMail({ ...mail, db: tapped.db, send: async () => {} });
  const stepped = [];
  await escalationClock({ db: tapped.db, send: async () => {}, today: '2026-12-15', step: async (due) => { stepped.push(due); } });
  assert.deepEqual(stepped, [{ vid: 'vid-owner-1', id: 7 }]);
  assert.equal(tapped.noted[0].conversation, 'web:vid-owner-1');
  // 认得出对话才记待办，带信的原文
  const [key, detail] = tapped.events.find((v) => v[0] === 'web:vid-owner-1') ?? [];
  assert.equal(key, 'web:vid-owner-1');
  assert.match(JSON.parse(detail).letter, /Dear Board/);
  // 对方回信记一条；记库失败（表还没建）不影响原来的处理
  await handleEscalationMail({ ...mail, sender: 'board@oak.org', subject: 'Re: Fence request [FG-ES-abc12345]', body: 'We will look at it.' });
  assert.deepEqual([noted[1].event, noted[1].facts.from, noted[1].facts.addressee, noted[1].facts.stage], ['reply_received', 'board@oak.org', true, 'reminded']);
  mails.length = 2;
  const broken = fakeDb();
  await handleEscalationMail({ ...mail, db: broken.db, send: async () => {} });
  const without = async (strings, ...values) => { if (strings[0].includes('case_event')) throw new Error('relation does not exist'); return broken.db(strings, ...values); };
  without.array = broken.db.array;
  let told = 0;
  assert.equal(await handleEscalationMail({ ...mail, db: without, send: async () => { told++; }, sender: 'board@oak.org', body: 'No.' }), true);
  assert.equal(told, 1);

  // 业主回 DONE：关掉，之后时钟不发
  const t = fakeDb();
  const tm = [];
  const tsend = async (to, m) => { tm.push({ to, ...m }); };
  await handleEscalationMail({ ...mail, db: t.db, send: tsend });
  await handleEscalationMail({ ...mail, db: t.db, send: tsend, subject: 'Re: We will check on your letter [FG-ES-abc12345]', body: 'DONE\n\nOn Dec 2 we wrote:\n> We will check' });
  assert.equal(t.cases[0].stage, 'closed');
  assert.equal(tm.at(-1).subject.startsWith('Closed'), true);
  assert.equal(await escalationClock({ db: t.db, send: tsend, today: '2027-01-30' }), 0);

  // 线上有人回复全部：每个人第一次回复告诉业主一声；不自动停提醒，业主回 DONE 才停
  const a = fakeDb();
  const am = [];
  const asend = async (to, m) => { am.push({ to, ...m }); };
  await handleEscalationMail({ ...mail, db: a.db, send: asend });
  assert.equal(await handleEscalationMail({ ...mail, db: a.db, send: asend, subject: 'Re: Fence request [FG-ES-abc12345]', body: 'We have reviewed it and the denial stands.', sender: 'board@oak.org' }), true);
  assert.equal(a.cases[0].stage, 'waiting', 'a reply does not stop the reminder by itself');
  assert.match(am.at(-1).subject, /^board@oak\.org replied to your letter/);
  assert.equal(am.at(-1).to, 'ana@example.com');
  assert.match(am.at(-1).body, /We cannot tell whether this settles it/);
  const afterFirst = am.length;
  await handleEscalationMail({ ...mail, db: a.db, send: asend, subject: 'Re: x [FG-ES-abc12345]', body: 'More words from the board', sender: 'board@oak.org' });
  assert.equal(am.length, afterFirst, 'the same person does not notify twice');
  await handleEscalationMail({ ...mail, db: a.db, send: asend, subject: 'Re: x [FG-ES-abc12345]', body: 'I agree with Ana', sender: 'ben@example.com' });
  assert.equal(am.length, afterFirst + 1, 'a second person does');
  // 业主回 DONE 才停
  await handleEscalationMail({ ...mail, db: a.db, send: asend, subject: 'Re: x [FG-ES-abc12345]', body: 'DONE' });
  assert.equal(a.cases[0].stage, 'closed');
  // 提醒期之后回复也会通知（已提醒的个案）
  const rm = fakeDb();
  const rmails = [];
  const rsend = async (to, m) => { rmails.push({ to, ...m }); };
  await handleEscalationMail({ ...mail, db: rm.db, send: rsend });
  await escalationClock({ db: rm.db, send: rsend, today: '2026-12-15' });
  const n0 = rmails.length;
  await handleEscalationMail({ ...mail, db: rm.db, send: rsend, subject: 'Re: x [FG-ES-abc12345]', body: 'Sorry for the delay, we will fix it.', sender: 'board@oak.org' });
  assert.equal(rmails.length, n0 + 1);

  // 有密钥时，提醒信也带事项页链接
  process.env.FRETGONE_MATTER_SECRET = 'test-secret';
  assert.match(reminderEmail('abc12345', { subject: '', letter: 'x'.repeat(50), sent_on: '2026-12-01', to: [], today: '2026-12-15' }).body, /follow it and add a comment here: https:\/\/fretgone\.com\/matter\/abc12345\./);
  // 要记录没回：给“问问每一户”的链接；不是要记录的信不给
  const { recordsRequestLetter } = await import('./records-request.mjs');
  const rec = reminderEmail('abc12345', { subject: 'HOA records request', letter: recordsRequestLetter({ need: ['ledger'] }), sent_on: '2026-12-01', to: [], today: '2026-12-15' }).body;
  assert.match(rec, /https:\/\/fretgone\.com\/owner-survey\?key=ES-abc12345\.[0-9a-f]{32}\n/);
  assert.doesNotMatch(rec, /undefined|Reply%20all/);
  assert.doesNotMatch(reminderEmail('abc12345', { subject: 'Fence', letter: 'x'.repeat(50), sent_on: '2026-12-01', to: [], today: '2026-12-15' }).body, /owner-survey/);
  delete process.env.FRETGONE_MATTER_SECRET;

  // 提醒信里没有收件人时，主题和正文仍然完整
  const r = reminderEmail('abc12345', { subject: '', letter: 'x'.repeat(50), sent_on: '2026-12-01', to: [], today: '2026-12-15' });
  assert.match(r.body, /Send it in one tap: mailto:\?cc=/);
  {
  const { reminderEmail: r } = await import('./escalation.mjs');
  const n = r('abc12345', { subject: 'Please enforce the community rules', letter: 'x', sent_on: '2026-12-01', today: '2026-12-15', to: [] }).body;
  assert.match(n, /Neighbors who see or hear[\s\S]*FG-GA-[a-z0-9]{8}[\s\S]*If the neighbor rents/);
  assert.doesNotMatch(r('abc12345', { subject: 'A note about the gate', letter: 'x', sent_on: '2026-12-01', today: '2026-12-15', to: [] }).body, /Bring others/);
}
{
  const { nextSteps } = await import('./escalation.mjs');
  assert.match(nextSteps('Reply to a violation notice', 'December 1, 2026', 'abcd1234').join('\n'), /FG-GA-abcd1234[\s\S]*management company/);
  assert.match(nextSteps('Request: the basis for the assessment increase', 'December 1, 2026').join('\n'), /special-meeting-preview/);
  assert.match(nextSteps('Request: a shared service charge', 'December 1, 2026').join('\n'), /special meeting/);
  assert.match(nextSteps('Request: a fee only some homes pay', 'December 1, 2026').join('\n'), /special meeting/);
  assert.equal(nextSteps('A note about the gate', 'December 1, 2026').length, 0);
}
{
  const { nextSteps } = await import('./escalation.mjs');
  assert.match(nextSteps('Request to approve a change to my home', 'December 1, 2026', 'abcd1234').join('\n'), /Do not start work[\s\S]*FG-GA-abcd1234[\s\S]*date%20it%20was%20received/);
}
{
  const { nextSteps } = await import('./escalation.mjs');
  for (const subject of ['HOA Records Request', 'HOA Financial Records Request', 'Request: the reserve study, funding plan and budget', 'Request: the management agreement and fees']) {
    assert.match(nextSteps(subject, 'December 1, 2026', 'abcd1234').join('\n'), /\$500[\s\S]*\$50 a day[\s\S]*FG-GA-abcd1234/, subject);
  }
}
// 对方回了、事没办成：按回法给下一步；到期那封不能再说“没收到回复”
{
  const run = async (reply, from = 'board@oak.org') => {
    const x = fakeDb();
    const out = [];
    const send = async (to, m) => { out.push({ to, ...m }); };
    const first = { db: x.db, send, subject: 'Fence request [FG-ES-abc12345]', body: 'Dear Board,\n\nPlease give me the reason in writing for the denial of my fence request.\n\nAna', sender: 'ana@example.com', recipients: ['board@oak.org'], today: '2026-12-01' };
    await handleEscalationMail(first);
    await handleEscalationMail({ ...first, subject: 'Re: Fence request [FG-ES-abc12345]', body: reply, sender: from, recipients: from === 'ana@example.com' ? ['contact@fretgone.com'] : ['ana@example.com', 'contact@fretgone.com'] });
    const onReply = out.length > 1 ? out.at(-1).body : '';
    await escalationClock({ db: x.db, send, today: '2026-12-15' });
    return { onReply, due: out.at(-1) };
  };
  const no = await run('Your request is denied.\n\nOn Dec 1, 2026 Ana wrote:\n> Please reply');
  assert.match(no.onReply, /It reads like a no[\s\S]*Ask what the no rests on[\s\S]*mailto:board@oak\.org/);
  assert.match(no.due.subject, /They replied/);
  assert.doesNotMatch(no.due.body, /have not received a written reply|not%20received/);
  assert.match(no.due.body, /I have your reply, and the matter is still open/);
  assert.match((await run('We have not voted on this yet.')).due.body, /nothing has been decided yet/);
  assert.match((await run('There is no money in the budget for that.')).onReply, /Ask what can be done now/);
  assert.match((await run('This is a civil matter between neighbors.')).onReply, /Ask where that comes from/);
  // 邻居回信不按董事会的话处理；自动回复不算回话
  assert.match((await run('I agree, they denied mine too.', 'ben@example.com')).due.subject, /Here is your second letter/);
  assert.match((await run('Automatic reply: I am out of the office.')).due.subject, /Here is your second letter/);
  // 业主自己告诉我们对方怎么回的
  assert.match((await run('They said no.\n\nOn Dec 1 we wrote:\n> the board has not voted', 'ana@example.com')).onReply, /It reads like a no/);
  // 他自己接着写给董事会的话不当成“对方怎么回的”
  const x = fakeDb(); const out = [];
  const first = { db: x.db, send: async (to, m) => out.push({ to, ...m }), subject: 'Fence request [FG-ES-abc12345]', body: 'Dear Board,\n\nPlease give me the reason in writing for my fence request.\n\nAna', sender: 'ana@example.com', recipients: ['board@oak.org'], today: '2026-12-01' };
  await handleEscalationMail(first);
  await handleEscalationMail({ ...first, subject: 'Re: Fence request [FG-ES-abc12345]', body: 'My request was denied without a reason.' });
  assert.equal(out.length, 1);
  // 认不出的回法：不给步子，但到期仍不说“没收到回复”
  const vague = await run('Thanks for your note.');
  assert.doesNotMatch(vague.onReply, /It reads like/);
  assert.match(vague.due.subject, /They replied/);
  console.log('ok: next step after a reply');
}
console.log('escalation tests passed');
}
main().catch((e) => { console.error(e); process.exit(1); });

// 没有专门步骤的事项：到期那封带“叫上别的住户”；小区以外的收信人（密送）不提董事会议程。
{
  const { reminderEmail: r, newOutsideRef, sentAck } = await import('./escalation.mjs');
  const c = { subject: 'A note about the gate', letter: 'x'.repeat(50), sent_on: '2026-12-01', today: '2026-12-15', to: ['a@b.com'] };
  assert.match(r('abc12345', c).body, /If other homes have the same question[\s\S]*FG-GA-/);
  const out = newOutsideRef();
  assert.match(out, /^x0x[a-z0-9]{6}$/);
  const body = r(out, { ...c, subject: 'Your work near my home' }).body;
  assert.doesNotMatch(body, /board meeting|each director|FG-GA-/);
  assert.match(body, /let the board know/);
  assert.match(body, /Send it in one tap: mailto:a@b\.com\?cc=&subject=Second%20request[^&\s]*&body=/);
  assert.doesNotMatch(body.match(/Send it in one tap: (\S+)/)[1], /contact%40|FG-ES/);
  assert.match(r(out, { ...c, subject: 'Final request: refund owed to our association' }).body, /Tell the other directors/);
  assert.match(sentAck(out, { sentOn: '2026-12-01', due: '2026-12-15', hasRecipients: true }).body, /You told us you sent/);
  console.log('ok: outsider follow-up');
}

// 到期日按信里的日期走时，第二封里的天数跟着实际天数。
assert.match(reminderEmail('abc12345', { subject: '', letter: 'x'.repeat(50), sent_on: '2026-12-01', follow_due: '2026-12-08', to: [], today: '2026-12-08' }).subject, /^7 days have passed/);

// 信里写明了答复日期：就用那天当到期日。
{
  const { db, cases } = fakeDb();
  const mails = [];
  await handleEscalationMail({ db, send: async (to, mail) => { mails.push(mail); }, subject: 'Fence request [FG-ES-dated001]', body: body.replace('Please reply in writing.', 'Please reply in writing by December 31.'), sender: 'ana@example.com', recipients: ['board@oak.org', 'contact@fretgone.com'], today: '2026-12-01' });
  assert.equal(cases[0].follow_due, '2026-12-31');
  assert.match(mails[0].subject, /in 30 days/);
  assert.match(mails[0].body, /December 31, 2026/);
}

// 到期天数不是 14 的也叫 AI 走一步，天数用实际过的。
{
  const { db, events, taps } = fakeDb();
  const send = async () => {};
  await handleEscalationMail({ db, send, subject: 'Fence request [FG-ES-dated002]', body: body.replace('Please reply in writing.', 'Please reply in writing by December 8.'), sender: 'ana@example.com', recipients: ['board@oak.org', 'contact@fretgone.com'], today: '2026-12-01' });
  taps.push({ ref: 'dated002', vid: 'v1' });
  const ran = [];
  await escalationClock({ db, send, today: '2026-12-08', step: async (due) => { ran.push(due); } });
  assert.equal(ran.length, 1);
  assert.equal(JSON.parse(events.find((v) => v[0] === 'web:v1')[1]).days, 7);
}
