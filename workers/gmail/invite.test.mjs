import assert from 'node:assert/strict';
import { approveInvites, askInvite, handleInviteMail, inviteLine, inviteMail, inviteReference, saysYes, sentLine } from './invite.mjs';

const rows = [], due = [];
let kase = { reference: 'abc12345', subject: 'Dues increase [FG-ES-abc12345]', owner_email: 'ana@example.com', recipients: ['board@oak.org'] };
const sql = async (s, ...v) => {
  const q = s.join('?').replace(/\s+/g, ' ');
  if (q.startsWith('select id, ref, detail')) return rows.filter((r) => r.step === v[0]).reverse();
  if (q.startsWith('select c.reference')) return kase && v[0] === 'v1' ? [kase] : [];
  if (q.includes("set ref = 'dropped'")) { rows.find((r) => r.id === v[0]).ref = 'dropped'; return []; }
  if (q.includes("values ('invite'")) { rows.push({ id: rows.length + 1, step: v[0], ref: 'asked', detail: v[1], created_at: new Date() }); return []; }
  if (q.includes("set ref = 'sent'")) { const r = rows.find((x) => x.id === v[0] && x.ref === 'asked'); if (!r) return []; r.ref = 'sent'; return [r]; }
  if (q.startsWith('select id, step as key')) { const r = rows.find((x) => x.ref === 'sent' && x.detail.includes(v[0])); return r ? [{ id: r.id, key: r.step, detail: r.detail }] : []; }
  if (q.startsWith('update fretgone.funnel_event set detail')) { rows.find((r) => r.id === v[1]).detail = v[0]; return []; }
  if (q.includes("values ('due_step'")) { due.push({ key: v[0], ...JSON.parse(v[1]) }); return [{ id: 7 }]; }
  throw new Error(q);
};
process.env.FRETGONE_MATTER_SECRET = 'test';
const said = 'My neighbor in unit 3 wants in, cy@example.com.';
const ask = { name: 'Cy', email: 'Cy@example.com', ask: 'Come to the January 14 meeting and say whether you got any vote notice.', their_name: 'Ana' };
assert.deepEqual((await askInvite(sql, 'web:v1', { name: 'Cy' }, said)).missing, ['email', 'ask', 'their_name']);
assert.match((await askInvite(sql, 'web:v1', { ...ask, email: 'made@up.com' }, said)).error, /never gave/);
assert.match((await askInvite(sql, 'web:v2', ask, said)).error, /nothing to show yet/, '还没寄过信的，不替他给陌生人发信');
assert.match((await askInvite(sql, 'web:v1', { ...ask, email: 'board@oak.org' }, `${said} board@oak.org`)).error, /already on this thread/);
assert.equal(rows.length, 0);
const got = await askInvite(sql, 'web:v1', ask, said);
assert.equal(got.sent, false);
assert.match(got.shown_to_them, /write to Cy \(cy@example\.com\) for you\?[\s\S]*January 14[\s\S]*not your chat with us\. Reply YES/);
assert.match(inviteLine({ name: 'Cy', email: 'c@x', ask: 'x' }, true), /单独回一个“好”/);
// 单独一句同意才算，而且上一句得正问着。
for (const t of ['Yes', 'yes, send it', '好', '发吧', 'OK.']) assert.ok(saysYes(t), t);
for (const t of ['yes but not the address', 'no', 'Yes. And what about late fees?', '好像不对', '']) assert.ok(!saysYes(t), t);
assert.equal((await approveInvites(sql, 'web:v1', 'Something else we said.')).length, 0);
assert.equal((await approveInvites(sql, 'web:v9', got.shown_to_them)).length, 0);
const [x] = await approveInvites(sql, 'web:v1', `The meeting is late.\n\n${got.shown_to_them}`);
assert.equal(x.email, 'cy@example.com');
assert.equal((await approveInvites(sql, 'web:v1', got.shown_to_them)).length, 0, '同一封不发两次');
const m = inviteMail(x);
assert.equal(inviteReference(m.subject), x.id);
assert.match(m.subject, /^Ana asks for your help: Dues increase \[FG-IN-/);
assert.match(m.body, /Ana \(ana@example\.com\) asked us[\s\S]*fretgone\.com\/matter\/abc12345\.[\s\S]*not sent to the board[\s\S]*reply NO/);
assert.equal(sentLine(['Cy', 'Dee']), 'Sent to Cy and Dee. When they answer, I will tell you and take the next step.');
// 回信：只认本人、核验过、不是自动回复的；接回业主那段对话；同一封不接两遍。
const steps = [], mails = [];
const reply = (text, o = {}) => handleInviteMail({ db: sql, send: async (to, y) => { mails.push([to, y.subject]); }, subject: `Re: ${m.subject}`, text, sender: 'cy@example.com', signed: true, step: (d) => steps.push(d), ...o });
assert.equal(await reply('I am in.', { signed: false }), false);
assert.equal(await reply('I am in.', { sender: 'x@example.com' }), false);
assert.equal(await reply('I am away.', { auto: true }), false);
assert.equal(await reply('I am in. I never got a vote notice either.'), true);
assert.equal(await reply('I am in.  I never got a vote notice either.'), false);
assert.deepEqual(steps, [{ vid: 'v1', id: 7 }]);
assert.equal(due[0].key, 'web:v1');
assert.equal(due[0].reply, 'Cy (cy@example.com) wrote:\nI am in. I never got a vote notice either.');
assert.deepEqual(mails[0][0], 'cy@example.com');
// 说不参加：告诉业主，以后不再写给他。
assert.equal(await reply('No thanks.'), true);
assert.match(mails[1][1], /not part of this/);
assert.equal(await reply('Wait, one more thing'), false);
assert.match((await askInvite(sql, 'web:v1', ask, said)).error, /asked not to be part/);
// 没回过的最多三封。
const dee = { ...ask, name: 'Dee', email: 'dee@example.com' }, saidDee = `${said} dee@example.com`;
for (let i = 0; i < 3; i++) await approveInvites(sql, 'web:v1', (await askInvite(sql, 'web:v1', { ...dee, ask: `Question ${i}` }, saidDee)).shown_to_them);
assert.match((await askInvite(sql, 'web:v1', dee, saidDee)).error, /has not answered/);
console.log('invite tests passed');
