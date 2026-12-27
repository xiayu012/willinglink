// 全用假电话、假库：不联系任何人。
import assert from 'node:assert/strict';
import { callOpening, endCall, handlePhoneCallMail, isOfficeLine, phoneCallClock, phoneHandOn, resultWords } from './phone-call.mjs';

const rows = [], mails = [], due = [], dialed = [];
const sql = async (s, ...v) => {
  const q = s.join('?').replace(/\s+/g, ' ');
  if (q.includes("strpos(detail, ?) > 0 limit 1") && q.startsWith('select id, ref')) return rows.filter((r) => r.detail.includes(v[0]));
  if (q.includes("set ref = 'dropped'")) return rows.filter((r) => r.id === v[0] && ['asked', 'approved'].includes(r.ref)).map((r) => Object.assign(r, { ref: 'dropped' }));
  if (q.includes("set ref = 'approved'")) return rows.filter((r) => r.id === v[0] && r.ref === 'asked').map((r) => Object.assign(r, { ref: 'approved' }));
  if (q.includes("set ref = 'done'")) return rows.filter((r) => r.ref === 'ended').map((r) => Object.assign(r, { ref: 'done' }));
  if (q.includes("set ref = 'ended'")) { for (const r of rows.filter((x) => x.id === v[1] && x.ref === 'calling')) Object.assign(r, { ref: 'ended', detail: JSON.stringify({ ...JSON.parse(r.detail), result: JSON.parse(v[0]) }) }); return []; }
  if (q.includes("ref = 'calling'") && q.startsWith('select id, detail')) return rows.filter((r) => r.ref === 'calling');
  if (q.startsWith('select id, step, detail')) return rows.filter((r) => r.ref === 'approved');
  if (q.startsWith('select count(*)')) { const d = rows.filter((r) => r.id !== v[2] && r.detail.includes(v[3])); return [{ same: d.filter((r) => r.detail.includes(v[0])).length, mine: d.filter((r) => r.step === v[1]).length }]; }
  if (q.includes("set ref = 'calling'")) return rows.filter((r) => r.id === v[1] && r.ref === 'approved').map((r) => Object.assign(r, { ref: 'calling', detail: v[0] }));
  if (q.startsWith('select step from fretgone.funnel_event')) return [{ step: `${String(v[0]).trim()} fence letter` }];
  if (q.startsWith('insert into fretgone.funnel_event')) { due.push({ key: v[0], ...JSON.parse(v[1]) }); return [{ id: due.length }]; }
  throw new Error(q);
};
const send = async (to, m) => { mails.push({ to, ...m }); };
const call = { confirm: 'abcdef0123', email: 'ana@example.com', who: 'Oak Management', phone: '+14015550100', kind: 'ask', message: 'When will the 2027 budget be sent to owners?', name: 'Ana', home: 'unit 4', state: 'Rhode Island' };
const add = (step, c = call) => { const r = { id: rows.length + 1, step, ref: 'asked', detail: JSON.stringify(c), created_at: new Date() }; rows.push(r); return r; };
const first = add('web:v1');
const reply = (body, extra = {}) => handlePhoneCallMail({ db: sql, send, subject: `Re: x [FG-PC-${call.confirm}]`, body, sender: call.email, signed: true, ...extra });

// 开关默认关。
delete process.env.FRETGONE_PHONE_HAND; process.env.FRETGONE_AI_CALLS = '1';
assert.equal(phoneHandOn(), false);
const open = new Date('2026-12-28T16:00:00Z'), night = new Date('2026-12-28T04:00:00Z'), saturday = new Date('2026-12-26T16:00:00Z');
const dial = async (x) => { dialed.push(x); return 'CA1'; };
const clock = (now, over = {}) => phoneCallClock({ sql, send, dial, now, step: (d) => due.push({ stepped: d }), ...over });
// 别人、没核验、不是一个词 yes，都不算同意。
await reply('yes', { sender: 'x@example.com' });
await reply('yes', { signed: false });
await reply('yes but ask about parking instead');
assert.equal(first.ref, 'asked');
await reply('YES');
assert.equal(first.ref, 'approved');
assert.equal(await clock(open), 0, '开关关着不打');
process.env.FRETGONE_PHONE_HAND = '1';
for (const at of [night, saturday]) assert.equal(await clock(at), 0);
assert.equal(await clock(open), 1);
assert.equal(await clock(open), 0, '同一通不打第二次');
assert.equal(dialed.length, 1);
assert.equal(dialed[0].to, '+14015550100');
assert.match(dialed[0].url, /\/api\/fretgone\/phone-call\?c=[a-z0-9]{24}&s=answer$/);
// 同一个号码一天一次，换个人也一样。
add('web:v2', { ...call, confirm: 'ffffffffff' }).ref = 'approved';
assert.equal(await clock(open), 0);
// 结果：原话寄给本人，记一条待办接回原对话，只做一次。
first.detail = JSON.stringify({ ...JSON.parse(first.detail), turns: [{ who: 'assistant', text: callOpening(call) }, { who: 'them', text: 'It goes out Friday.' }] });
await endCall(sql, first.id, 'answered');
mails.length = 0; due.length = 0;
await clock(night); await clock(night);
assert.equal(mails.length, 1);
assert.equal(mails[0].to, call.email);
assert.match(mails[0].body, /They said:\n“It goes out Friday.”/);
assert.equal(due.length, 2);
assert.deepEqual([due[0].key, due[0].case, due[0].stepped], ['web:v1', 'phone-1', undefined]);
assert.match(due[0].reply, /It goes out Friday/);
assert.deepEqual(due[1].stepped, { vid: 'v1', id: 1 });
// 邮件那边的对话接回同一份往来。
const mail = add('email:ana@example.com', { ...call, confirm: '1111111111', phone: '+14015550111' });
mail.ref = 'approved';
assert.equal(await clock(new Date('2026-12-29T16:00:00Z'), { dial: async () => null }), 0, '拨不出去');
due.length = 0;
await clock(night);
const back = due.find((d) => d.key === 'email:ana@example.com');
assert.equal(back.thread, 'fence letter');
assert.match(back.reply, /did not go through/);
assert.match(resultWords({ ...call, result: 'voicemail' }), /left your message/);
assert.match(resultWords({ ...call, result: 'no answer' }), /Nobody answered/);
// 手机、住宅座机、查不出来的都不打。
Object.assign(process.env, { TWILIO_ACCOUNT_SID: 'x', TWILIO_AUTH_TOKEN: 'y' });
const looks = (type, caller) => isOfficeLine('+14015550100', async () => ({ ok: true, json: async () => ({ line_type_intelligence: { type }, caller_name: { caller_type: caller } }) }));
assert.deepEqual([await looks('landline', 'BUSINESS'), await looks('fixedVoip', 'BUSINESS'), await looks('tollFree', null)], [true, true, true]);
assert.deepEqual([await looks('mobile', 'BUSINESS'), await looks('landline', 'CONSUMER'), await looks('landline', null), await isOfficeLine('+14015550100', async () => { throw new Error('x'); })], [false, false, false, false]);
console.log('phone call tests passed');
