import assert from 'node:assert/strict';
import { approveCall, approvedLine, askCall, askLine, callOpening, finish, isOfficeLine, officeCallClock, resultWords, saysYes } from './office-call.mjs';

const rows = [], told = [];
const sql = async (s, ...v) => {
  const q = s.join('?').replace(/\s+/g, ' ');
  const mine = (k) => rows.filter((r) => r.step === k);
  if (q.includes("set ref = 'dropped'")) { for (const r of mine(v[0])) if (r.ref === 'asked') r.ref = 'dropped'; return []; }
  if (q.startsWith('insert into fretgone.funnel_event')) { rows.push({ id: rows.length + 1, step: v[0], ref: 'asked', detail: v[1] }); return []; }
  if (q.includes("set ref = 'approved'")) { const r = mine(v[0]).filter((x) => x.ref === 'asked').at(-1); if (r) r.ref = 'approved'; return r ? [r] : []; }
  if (q.startsWith('select id, step, detail')) return rows.filter((r) => r.ref === 'approved');
  if (q.startsWith('select count(*)')) { const d = rows.filter((r) => ['calling', 'done'].includes(r.ref) && r.id !== v[2] && r.detail.includes(v[3])); return [{ same: d.filter((r) => r.detail.includes(v[0])).length, mine: d.filter((r) => r.step === v[1]).length }]; }
  if (q.includes("set ref = 'calling'")) { const r = rows.find((x) => x.id === v[1] && x.ref === 'approved'); if (!r) return []; r.ref = 'calling'; r.detail = v[0]; return [r]; }
  if (q.includes("set ref = 'done'")) { const r = rows.find((x) => x.id === v[0] && x.ref === 'calling'); if (!r) return []; r.ref = 'done'; return [r]; }
  if (q.startsWith('insert into fretgone.outbox')) { told.push(v); return []; }
  throw new Error(q);
};
const said = 'The manager is Oak Management, (401) 555-0100. I am Ana, unit 4, Rhode Island.';
const ask = { who: 'Oak Management', number: '401-555-0100', ask: 'When will the 2027 budget be sent to owners?', their_name: 'Ana', their_home: 'unit 4', state: 'Rhode Island' };
const yes = async () => true;
assert.deepEqual((await askCall(sql, 'web:a', { number: '1' }, said, yes)).missing, ['who', 'ask', 'their_name', 'state']);
assert.match((await askCall(sql, 'web:a', { ...ask, number: '401 555 0199' }, said, yes)).error, /never gave this number/);
assert.match((await askCall(sql, 'web:a', ask, said, async () => false)).error, /business landlines/);
assert.equal(rows.length, 0);
const got = await askCall(sql, 'web:a', ask, said, yes);
assert.equal(got.called, false);
assert.equal(got.shown_to_them, 'Should our AI assistant make this call? To Oak Management, (401) 555-0100, for Ana, asking: “When will the 2027 budget be sent to owners?” Reply YES and we call.');
// 单独一句同意才算。
for (const t of ['Yes', 'yes, call them', 'Go ahead.', '打吧', '同意']) assert.ok(saysYes(t), t);
for (const t of ['yes but ask about parking instead', 'yes?', 'no', 'not yet', '先别打', 'Yes. Also what is a CC&R?', '']) assert.ok(!saysYes(t), t);
// 没点头之前，到了办公时间也不打。
process.env.FRETGONE_AI_CALLS = '1';
const open = new Date('2026-12-28T16:00:00Z'), night = new Date('2026-12-28T04:00:00Z'), saturday = new Date('2026-12-26T16:00:00Z'), dialed = [];
const dial = async (x) => { dialed.push(x); return 'CA1'; };
assert.equal(await officeCallClock({ sql, dial, now: open }), 0);
assert.equal((await approveCall(sql, 'web:b')), null);
const c = await approveCall(sql, 'web:a');
assert.match(approvedLine(c, open), /within a few minutes/);
assert.match(approvedLine(c, saturday), /closed now/);
for (const at of [night, saturday]) assert.equal(await officeCallClock({ sql, dial, now: at }), 0);
process.env.FRETGONE_AI_CALLS = '0';
assert.equal(await officeCallClock({ sql, dial, now: open }), 0, '总开关关着不打');
process.env.FRETGONE_AI_CALLS = '1';
assert.equal(await officeCallClock({ sql, dial, now: open }), 1);
assert.equal(await officeCallClock({ sql, dial, now: open }), 0, '同一通不打第二次');
assert.equal(dialed.length, 1);
assert.equal(dialed[0].to, '+14015550100');
assert.equal(callOpening(c), 'Hi, this is an automated assistant calling for Ana at unit 4. When will the 2027 budget be sent to owners?');
// 同一个号码一天一次，换个人问也一样。
await askCall(sql, 'web:b', ask, said, yes); await approveCall(sql, 'web:b');
assert.equal(await officeCallClock({ sql, dial, now: open }), 0);
assert.equal(await officeCallClock({ sql, dial: async () => null, now: new Date('2026-12-29T16:00:00Z') }), 0);
assert.match(told[0][1], /did not go through on our side/);
// 结果只告诉一次，写对方原话。
assert.ok(await finish(sql, 1, 'answered')); assert.ok(!(await finish(sql, 1, 'answered')));
assert.equal(told.filter((x) => x[2] === 'office_call:1').length, 1);
assert.equal(resultWords({ ...c, turns: [{ who: 'assistant', text: 'Hi' }, { who: 'them', text: 'It goes out Friday.' }] }), 'Our AI assistant called Oak Management, (401) 555-0100. They said:\n“It goes out Friday.”');
assert.match(resultWords(c, 'voicemail'), /left your question/); assert.match(resultWords(c, 'no answer'), /Nobody answered/);
assert.match(askLine(c, true), /打给 Oak Management，\(401\) 555-0100/);
// 手机、住宅座机、查不出来的都不打。
Object.assign(process.env, { TWILIO_ACCOUNT_SID: 'x', TWILIO_AUTH_TOKEN: 'y' });
const looks = (type, caller) => isOfficeLine('+14015550100', async () => ({ ok: true, json: async () => ({ line_type_intelligence: { type }, caller_name: { caller_type: caller } }) }));
assert.deepEqual([await looks('landline', 'BUSINESS'), await looks('fixedVoip', 'BUSINESS'), await looks('tollFree', null)], [true, true, true]);
assert.deepEqual([await looks('mobile', 'BUSINESS'), await looks('landline', 'CONSUMER'), await looks('landline', null), await isOfficeLine('+14015550100', async () => { throw new Error('x'); })], [false, false, false, false]);
console.log('office call tests passed');
