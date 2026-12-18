import assert from 'node:assert/strict';
import { classifyReply, groupClock, groupReference, groupTag, handleGroupMail, signerOf, summaryEmail } from './group-tally.mjs';

assert.equal(groupReference('Neighbors: let us look into this [FG-GA-abc12345]'), 'abc12345');
assert.equal(groupReference('Re: Fwd: x [fg-ga-ABC12345]'), 'abc12345');
assert.equal(groupReference('no tag'), null);
assert.equal(groupTag('abc12345'), '[FG-GA-abc12345]');

// 回答分类
assert.equal(classifyReply('Yes, I would like to look into this.\n\nOn Mon, Dec 1 Ana wrote:\n> no'), 'yes');
assert.equal(classifyReply('Count me in!'), 'yes');
assert.equal(classifyReply("I'm in. I can share the cost."), 'yes');
assert.equal(classifyReply('No thanks'), 'no');
assert.equal(classifyReply("I don't think so."), 'no');
assert.equal(classifyReply('Not interested.'), 'no');
assert.equal(classifyReply('I need more information first'), 'info');
assert.equal(classifyReply('I have a question about the cost'), 'info');
assert.equal(classifyReply('Thanks for letting us know'), 'other');
assert.equal(classifyReply(''), 'other');

function fakeDb() {
  const cases = []; const replies = []; const events = [];
  const db = async (strings, ...values) => {
    const q = strings.join('?').replace(/\s+/g, ' ');
    if (/^select reference, organizer_email, stage/.test(q)) return cases.filter((c) => c.reference === values[0]).map((c) => ({ ...c }));
    if (/^insert into fretgone.group_case/.test(q)) {
      const [reference, organizer_email, subject, invited, count_due] = values;
      if (cases.some((c) => c.reference === reference)) return [];
      cases.push({ reference, organizer_email, subject, invited, count_due, stage: 'open' });
      return [{ reference }];
    }
    if (/^update fretgone.group_case set stage='closed', updated_at=now\(\) where reference/.test(q)) { cases.find((c) => c.reference === values[0]).stage = 'closed'; return []; }
    if (/^update fretgone.group_case set stage='closed'/.test(q)) {
      const today = values[0];
      const due = cases.filter((c) => c.stage === 'open' && c.count_due <= today);
      due.forEach((c) => { c.stage = 'closed'; });
      return due.map((c) => ({ ...c }));
    }
    if (/^insert into fretgone.group_reply/.test(q)) {
      const [reference, from_email, answer, note] = values;
      const i = replies.findIndex((r) => r.reference === reference && r.from_email === from_email);
      if (i >= 0) replies[i] = { reference, from_email, answer, note }; else replies.push({ reference, from_email, answer, note });
      return [];
    }
    if (/^select from_email, answer, note/.test(q)) return replies.filter((r) => r.reference === values[0]).map((r) => ({ ...r }));
    if (/^insert into fretgone.funnel_event/.test(q)) { events.push(values); return []; }
    throw new Error('unexpected query: ' + q);
  };
  db.array = (x) => x;
  return { db, cases, replies, events };
}

async function main() {
  const { db, cases, replies } = fakeDb();
  const sent = [];
  const send = async (to, mail) => { sent.push({ to, mail }); };
  const invite = 'Dear neighbors,\n\nI would like to find out whether enough of us want to dissolve the association. Please reply by Reply all.';

  // 不是我们的标签、发件人是我们自己：不处理
  assert.equal(await handleGroupMail({ db, send, subject: 'hello', body: invite, sender: 'ana@example.com' }), false);
  assert.equal(await handleGroupMail({ db, send, subject: 'x [FG-GA-abc12345]', body: invite, sender: 'contact@fretgone.com' }), false);

  // 发起人的邀请：记个案，回一句话，收信人去掉自己和我们
  assert.equal(await handleGroupMail({ db, send, subject: 'Neighbors: let us look into this [FG-GA-abc12345]', body: invite, sender: 'ana@example.com', recipients: ['ben@example.com', 'cy@example.com', 'contact@fretgone.com', 'ana@example.com'], today: '2026-12-17' }), true);
  assert.equal(cases.length, 1);
  assert.deepEqual(cases[0].invited, ['ben@example.com', 'cy@example.com']);
  assert.equal(cases[0].count_due, '2026-12-24');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'ana@example.com');
  assert.match(sent[0].mail.body, /until 2026-12-24/);
  assert.match(sent[0].mail.body, /never send anything to your neighbors/);

  // 重复投递同一封：不再回
  await handleGroupMail({ db, send, subject: 'Neighbors: let us look into this [FG-GA-abc12345]', body: invite, sender: 'ana@example.com', recipients: [], today: '2026-12-17' });
  assert.equal(sent.length, 1);

  // 邻居回复：记答案，不回信；同一个人改答案只算一条
  await handleGroupMail({ db, send, subject: 'Re: Neighbors: let us look into this [FG-GA-abc12345]', body: 'Yes, count me in.\n\n> Dear neighbors', sender: 'ben@example.com' });
  await handleGroupMail({ db, send, subject: 'Re: Neighbors: let us look into this [FG-GA-abc12345]', body: 'Need more information first', sender: 'cy@example.com' });
  await handleGroupMail({ db, send, subject: 'Re: Neighbors: let us look into this [FG-GA-abc12345]', body: 'Yes, I am in', sender: 'cy@example.com' });
  await handleGroupMail({ db, send, subject: 'Re: Neighbors: let us look into this [FG-GA-abc12345]', body: 'No thanks', sender: 'dee@example.com' });
  assert.equal(replies.length, 3);
  assert.equal(replies.find((r) => r.from_email === 'cy@example.com').answer, 'yes');
  assert.equal(sent.length, 1);

  // 没到期：不发统计
  assert.equal(await groupClock({ db, send, today: '2026-12-20' }), 0);
  assert.equal(sent.length, 1);
  // 到期：发一次统计
  assert.equal(await groupClock({ db, send, today: '2026-12-24' }), 1);
  assert.equal(sent.length, 2);
  assert.equal(sent[1].to, 'ana@example.com');
  assert.match(sent[1].mail.body, /Yes: 2/);
  assert.match(sent[1].mail.body, /No: 1/);
  assert.match(sent[1].mail.body, /- ben@example\.com: Yes/);
  assert.match(sent[1].mail.body, /Do it together with your neighbors/);
  assert.equal(await groupClock({ db, send, today: '2026-12-30' }), 0);
  assert.equal(sent.length, 2);
  // 关闭后的回复不再记
  await handleGroupMail({ db, send, subject: 'Re: x [FG-GA-abc12345]', body: 'Yes', sender: 'eve@example.com' });
  assert.equal(replies.length, 3);

  // 发起人回 DONE：提前关
  await handleGroupMail({ db, send, subject: 'Another [FG-GA-zzz99999]', body: invite, sender: 'ana@example.com', recipients: ['ben@example.com'], today: '2026-12-17' });
  const before = sent.length;
  await handleGroupMail({ db, send, subject: 'Re: Another [FG-GA-zzz99999]', body: 'DONE', sender: 'ana@example.com' });
  assert.equal(cases.find((c) => c.reference === 'zzz99999').stage, 'closed');
  assert.equal(sent.length, before + 1);
  assert.match(sent.at(-1).mail.subject, /^Closed/);

  // 没人答复的统计也能发
  assert.match(summaryEmail('abc', { subject: 'x', replies: [] }).body, /No one has replied/);
  // 联名邀请：统计里带可贴进联名信的签名栏
  assert.equal(signerOf({ note: 'Yes, Ana Ruiz, Unit 3', from_email: 'a@x.com' }), 'Ana Ruiz, Unit 3');
  assert.equal(signerOf({ note: 'Yes', from_email: 'a@x.com' }), 'a@x.com');
  const co = summaryEmail('abc', { subject: 'Neighbors: please co-sign a request to the board', replies: [{ from_email: 'a@x.com', answer: 'yes', note: 'Yes, Ana Ruiz, Unit 3' }, { from_email: 'b@x.com', answer: 'no', note: 'No' }, { from_email: 'c@x.com', answer: 'yes', note: "I'm in. Ben Lee, Unit 5" }] });
  assert.match(co.body, /Owners signing the joint letter/);
  assert.match(co.body, /Ana Ruiz, Unit 3; Ben Lee, Unit 5/);
  assert.doesNotMatch(summaryEmail('abc', { subject: 'Neighbors: let us look into this', replies: [{ from_email: 'a@x.com', answer: 'yes', note: 'Yes' }] }).body, /joint letter, here are/);
  process.env.FRETGONE_MATTER_SECRET = 'test-secret';
  assert.match(summaryEmail('abc12345', { subject: 'x', replies: [] }).body, /add a comment here: https:\/\/fretgone\.com\/matter\/abc12345\./);
  delete process.env.FRETGONE_MATTER_SECRET;
  console.log('group-tally tests passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
