import assert from 'node:assert/strict';
import { cleanSubject, escalationClock, escalationReference, handleEscalationMail, mailtoHref, parseSentLetter, reminderEmail, secondLetter } from './escalation.mjs';

// 标签和主题
assert.equal(escalationReference('Request for the reason [FG-ES-abc12345]'), 'abc12345');
assert.equal(escalationReference('Re: Fwd: Request [fg-es-ABC12345]'), 'abc12345');
assert.equal(escalationReference('no tag here'), null);
assert.equal(cleanSubject('Fwd: Request for the reason [FG-ES-abc12345]'), 'Request for the reason');

// 业主发出的信：收信人去掉发件人和我们；引用部分去掉
const body = `Dear Board,\n\nI am writing about the fence denial. Please give me the reason in writing and a review.\n\nPlease reply by December 31.\n\nAna\n\nOn Mon, Dec 1, 2026 at 9:00 AM Someone wrote:\n> old text`;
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
  const cases = []; const events = [];
  const db = async (strings, ...values) => {
    const q = strings.join('?').replace(/\s+/g, ' ');
    if (/^select reference, owner_email, stage/.test(q)) return cases.filter((c) => c.reference === values[0]).map((c) => ({ reference: c.reference, owner_email: c.owner_email, stage: c.stage }));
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
    if (/^insert into fretgone.funnel_event/.test(q)) { events.push(values); return []; }
    throw new Error('unexpected query: ' + q);
  };
  db.array = (x) => x;
  return { db, cases, events };
}

async function main() {
  const { db, cases, events } = fakeDb();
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

  // 业主回 DONE：关掉，之后时钟不发
  const t = fakeDb();
  const tm = [];
  const tsend = async (to, m) => { tm.push({ to, ...m }); };
  await handleEscalationMail({ ...mail, db: t.db, send: tsend });
  await handleEscalationMail({ ...mail, db: t.db, send: tsend, subject: 'Re: We will check on your letter [FG-ES-abc12345]', body: 'DONE\n\nOn Dec 2 we wrote:\n> We will check' });
  assert.equal(t.cases[0].stage, 'closed');
  assert.equal(tm.at(-1).subject.startsWith('Closed'), true);
  assert.equal(await escalationClock({ db: t.db, send: tsend, today: '2027-01-30' }), 0);

  // 对方回复全部（带着我们的标签）：停掉提醒、告诉业主；业主回 REOPEN 再等 14 天
  const a = fakeDb();
  const am = [];
  const asend = async (to, m) => { am.push({ to, ...m }); };
  await handleEscalationMail({ ...mail, db: a.db, send: asend });
  assert.equal(await handleEscalationMail({ ...mail, db: a.db, send: asend, subject: 'Re: Fence request [FG-ES-abc12345]', body: 'We have reviewed it and the denial stands.', sender: 'board@oak.org' }), true);
  assert.equal(a.cases[0].stage, 'closed');
  assert.match(am.at(-1).subject, /^Someone answered your letter/);
  assert.equal(am.at(-1).to, 'ana@example.com');
  assert.match(am.at(-1).body, /board@oak\.org replied to your letter on December 1, 2026/);
  assert.equal(await escalationClock({ db: a.db, send: asend, today: '2027-01-30' }), 0);
  const before = am.length;
  await handleEscalationMail({ ...mail, db: a.db, send: asend, subject: 'Re: Someone answered your letter [FG-ES-abc12345]', body: 'REOPEN\n\n> text', today: '2026-12-05' });
  assert.equal(a.cases[0].stage, 'waiting');
  assert.equal(a.cases[0].follow_due, '2026-12-19');
  assert.equal(am.length, before + 1);
  // 同一个人的再次回复不会重复通知
  await handleEscalationMail({ ...mail, db: a.db, send: asend, subject: 'Re: x [FG-ES-abc12345]', body: 'More words from the board', sender: 'board@oak.org' });
  const afterSecond = am.length;
  await handleEscalationMail({ ...mail, db: a.db, send: asend, subject: 'Re: x [FG-ES-abc12345]', body: 'Even more', sender: 'board@oak.org' });
  assert.equal(am.length, afterSecond);

  // 提醒信里没有收件人时，主题和正文仍然完整
  const r = reminderEmail('abc12345', { subject: '', letter: 'x'.repeat(50), sent_on: '2026-12-01', to: [], today: '2026-12-15' });
  assert.match(r.body, /Send it in one tap: mailto:\?cc=/);
  console.log('escalation tests passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
