import assert from 'node:assert/strict';
import { handleGroupMail } from './group-tally.mjs';
import { answerIfSilent } from './unanswered-mail.mjs';

process.env.FRETGONE_MATTER_SECRET = 'test-secret';
const ID = 'a'.repeat(20);

/** 只有 pat 在名单里；group 是凑票的案子。 */
function world({ group = null, stage = 'open' } = {}) {
  const events = [], out = [];
  const db = async (q, ...v) => {
    const s = q.join('?');
    if (/_person (p join|where)/.test(s)) return v[1] === 'pat@example.com' ? [{ id: ID, role: 'board', starter: true, stage }] : [];
    if (/from fretgone\.group_case/.test(s)) return group ? [group] : [];
    if (/count\(\*\)/.test(s)) return [{ n: events.filter((e) => e === v[0]).length }];
    if (/insert into fretgone\.funnel_event/.test(s)) { events.push(v[0]); return []; }
    throw new Error(`unexpected query: ${s}`);
  };
  const send = async (to, m) => { out.push({ to, ...m }); };
  const mail = (subject, { from = 'pat@example.com', body = 'How do I change the date?', handle = async () => null, more = {} } = {}) =>
    answerIfSilent({ db, send, handle, headers: new Map(Object.entries({ subject, to: 'contact@fretgone.com', ...more })), body, sender: from, mailbox: 'contact@fretgone.com' });
  return { out, mail, db };
}

for (const [tag, isNot, path] of [['OS', 'an answer to the survey', 'owner-survey'], ['SA', 'a vote', 'assessment'], ['BC', 'a signature', 'board-consent']]) {
  const subject = `Re: x [FG-${tag}-0123456789]`;
  // 唯一的董事来信、没人可转：回他一封，带自己的页面；主题不带标签，他再回就由 AI 接
  let w = world();
  assert.equal(await w.mail(subject), true);
  assert.equal(w.out.length, 1);
  assert.equal(w.out[0].to, 'pat@example.com');
  assert.ok(w.out[0].body.includes(`does not count as ${isNot}`) && w.out[0].body.includes(`/${path}/${ID}.`));
  assert.doesNotMatch(w.out[0].subject, /\[FG-/);
  // 功能已经发过信：不补
  w = world();
  assert.equal(await w.mail(subject, { handle: (send) => send('board@example.com', { subject: 's', body: 'b' }) }), false);
  assert.deepEqual(w.out.map((m) => m.to), ['board@example.com']);
  // 只有附件或只有引用的旧信：说明附件不转
  for (const body of ['', '\n\nOn Mon, X wrote:\n> old', '> old']) {
    w = world();
    await w.mail(subject, { body });
    assert.match(w.out[0].body, /text only, not attachments/);
  }
  // 名单外的人：不给任何链接
  w = world();
  await w.mail(subject, { from: 'who@example.com' });
  assert.match(w.out[0].body, /not on the list/);
  assert.doesNotMatch(w.out[0].body, /https?:/);
  // 自动回复、系统地址、我们自己：不回
  for (const o of [{ more: { 'auto-submitted': 'auto-replied' } }, { more: { precedence: 'bulk' } }, { from: 'mailer-daemon@example.com' }, { from: 'contact@fretgone.com' }]) {
    w = world();
    assert.equal(await w.mail(subject, o), false);
    assert.equal(w.out.length, 0);
  }
  // 一天最多三封
  w = world();
  for (let i = 0; i < 5; i++) await w.mail(subject);
  assert.equal(w.out.length, 3);
}

{ // 董事问征询的事：短信里直接写明他现在能做什么，AI 接着答时往来里也看得到（曾答错“发出后不能改截止日”）
  for (const [stage, says] of [['draft', /change the question, the choices and the last day/], ['open', /give owners more time/], ['closed', /is closed/], ['cancelled', /own page/]]) {
    const w = world({ stage });
    await w.mail('Re: x [FG-OS-0123456789]');
    assert.match(w.out[0].body, says);
  }
}
for (const [stage, says] of [['draft', /stop it and start again/], ['signing', /change your answer until the deadline/], ['meeting', /ten minutes before/], ['done', /print the record/], ['cancelled', /own page/]]) {
  const w = world({ stage });
  await w.mail('Re: x [FG-BC-0123456789]');
  assert.match(w.out[0].body, says);
}
{ // 凑票：只回发起人单独写给我们的信；邻居不回；抄了别人的不插嘴
  const subject = 'Re: x [FG-GA-abc12345]';
  const open = { reference: 'abc12345', organizer_email: 'pat@example.com', stage: 'open', due: '2026-12-30' };
  let w = world({ group: open });
  const handle = (send) => handleGroupMail({ db: w.db, send, subject, body: 'Can I add someone?', sender: 'pat@example.com' });
  assert.equal(await w.mail(subject, { handle }), true);
  assert.match(w.out[0].body, /until 2026-12-30/);
  w = world({ group: { ...open, stage: 'closed' } });
  await w.mail(subject);
  assert.match(w.out[0].body, /is closed/);
  w = world({ group: open });
  assert.equal(await w.mail(subject, { from: 'ben@example.com' }), false);
  assert.equal(await w.mail(subject, { more: { cc: 'Ben <ben@example.com>' } }), false);
  assert.equal(w.out.length, 0);
  w = world();
  await w.mail(subject);
  assert.match(w.out[0].body, /not counting any replies/);
}
{ // 没有标签的信不归这里
  const w = world();
  assert.equal(await w.mail('hello'), false);
}
console.log('unanswered mail tests passed');
