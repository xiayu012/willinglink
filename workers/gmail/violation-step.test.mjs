import assert from 'node:assert/strict';
import { handleViolationMail } from './violation-case.mjs';
import { handleEmergencyReportMail } from './emergency-repair.mjs';
import { noteDirectorTap } from './violation-step.mjs';

/** 假库：funnel_event 和 binding 真的记，别的表给定行。 */
function fake({ talk = ['web:v-dir'], bound = [] } = {}) {
  const events = [], binds = [...bound];
  const tables = {
    violation_case: [{ ref: 'abcdefghij', state: 'California', kind: 'hoa', hoa_name: 'Oak', stage: 'noticed', data: { rule: 'r' }, evidence: null }],
    violation_person: [{ id: 'd1', role: 'board', name: 'Dee', email: 'dee@x.test' }, { id: 'd2', role: 'board', name: 'Bo', email: 'bo@x.test' }, { id: 'o1', role: 'owner', name: 'Ow', email: 'ow@x.test' }],
    violation_outbox: [{ body: 'Dear owner, please move the trailer.' }],
  };
  const db = async (s, ...v) => {
    const q = s.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('insert into fretgone.funnel_event')) {
      const literal = /values \('([a-z_]+)'(?:, '([a-z_]+)')?/.exec(q);
      const e = { id: events.length + 1 };
      if (literal[1] === 'letter_ref') Object.assign(e, { flow: 'letter_ref', ref: v[0], vid: v[1], detail: v[2] ?? null });
      else if (literal[1] === 'due_step') Object.assign(e, { flow: 'due_step', step: v[0], detail: v[1] });
      else if (literal[2] === 'reply_ai') Object.assign(e, { flow: 'escalation', step: 'reply_ai', ref: v[0], detail: v[1] });
      else Object.assign(e, { flow: literal[1] });
      events.push(e);
      return [{ id: e.id }];
    }
    if (q.startsWith('select 1 as seen from fretgone.funnel_event where flow in')) return talk.includes(v[0]) ? [{ seen: 1 }] : [];
    if (/flow ?= ?'letter_ref'/.test(q)) return events.filter((e) => e.flow === 'letter_ref' && e.ref === v[0]).slice(0, 1);
    if (/step='reply_ai'/.test(q)) return events.filter((e) => e.step === 'reply_ai' && e.ref === v[0]);
    if (q.includes('from fretgone.binding where a = ? and b = ?')) return binds.filter(([a, b]) => a === v[0] && b === v[1]);
    if (q.startsWith('insert into fretgone.binding')) { binds.push([v[0], v[1]]); return []; }
    if (q.startsWith('insert into')) return [];
    const table = /from fretgone\.(\w+)/.exec(q)?.[1];
    if (table === 'violation_person' && q.includes('where id = ?')) return tables.violation_person.filter((p) => p.id === v[0] && p.role === 'board');
    return tables[table] ?? [];
  };
  return { db, events, binds, due: () => events.filter((e) => e.flow === 'due_step') };
}

const owner = async (f, { signed = true, body = 'I will move it Friday.', sender = 'ow@x.test' } = {}) => {
  const sent = [], steps = [];
  await handleViolationMail({ db: f.db, send: async (to) => { sent.push(to); }, subject: 'Re: Notice [FG-VC-abcdefghij]', body, sender, mailbox: 'contact@fretgone.com', signed, step: (d) => steps.push(d) });
  return { sent, steps };
};

// 董事的浏览器里有对话才记；只记第一次。
let f = fake({ talk: [] });
assert.equal(await noteDirectorTap(f.db, 'abcdefghij', 'v-dir', 'd1'), false);
// 找不到对话：固定邮件照旧发给每位董事。
let got = await owner(f);
assert.deepEqual(got.sent, ['dee@x.test', 'bo@x.test']);
assert.equal(f.due().length, 0);

f = fake();
assert.equal(await noteDirectorTap(f.db, 'abcdefghij', 'v-dir', 'd1'), true);
assert.equal(await noteDirectorTap(f.db, 'abcdefghij', 'v-dir', 'd2'), false);
// 没核验的不接。
got = await owner(f, { signed: false });
assert.equal(got.steps.length, 0);
assert.equal(got.sent.length, 2);
// 接上了，但话寄不到他邮箱（没绑定）：固定邮件照发。
got = await owner(f);
assert.equal(got.steps.length, 1);
assert.equal(got.steps[0].vid, 'v-dir');
assert.equal(got.sent.length, 2);
assert.match(f.due()[0].detail, /please move the trailer.*I will move it Friday/);
// 同一封不接两遍。
got = await owner(f);
assert.equal(got.steps.length, 0);
assert.equal(f.due().length, 1);
// 寄得到（绑定过）：接手的那位不再收固定邮件，别的董事照收。
got = await owner(f, { body: 'Can I have two more weeks?' });
assert.equal(got.sent.length, 2);
f.binds.push(['email:dee@x.test', 'web:v-dir']);
got = await owner(f, { body: 'It is gone now.' });
assert.deepEqual(got.sent, ['bo@x.test']);
// 那位董事自己核验过的回信把邮箱和浏览器记成一个人。
const g = fake();
await noteDirectorTap(g.db, 'abcdefghij', 'v-dir', 'd1');
await owner(g, { sender: 'dee@x.test' });
assert.deepEqual(g.binds, [['email:dee@x.test', 'web:v-dir']]);

// 修理公司接单：核验过才接回批方案那位董事的对话，同一封不接两遍，下一张单照接。
const e = fake();
await noteDirectorTap(e.db, 'ab12cd34', 'v-dir');
const plan = { reference: 'ab12cd34', status: 'active', community: 'Oak', vendors: ['Harbor | plumbing | | dispatch@harbor.test'] };
const report = { number: 1, status: 'dispatched', reporter_email: 'ow@x.test', what: 'leak', location: '3B', phone: '', vendor_email: 'dispatch@harbor.test', vendor_name: 'Harbor' };
const edb = async (s, ...v) => {
  const q = s.join('?');
  if (/from fretgone\.emergency_plan_director/.test(q)) return [];
  if (/from fretgone\.emergency_plan\b/.test(q)) return [plan];
  if (/from fretgone\.emergency_report/.test(q)) return [report];
  if (/update fretgone\.emergency_report/.test(q)) return [{ number: 1 }];
  return e.db(s, ...v);
};
const steps = [];
const vendor = (number, signed) => handleEmergencyReportMail({ ref: 'ab12cd34', number, subject: `Re: Emergency [FG-EM-ab12cd34-${number}]`, body: 'Confirmed, 40 minutes', sender: 'dispatch@harbor.test' },
  { db: edb, sendPlain: async () => {}, replyText: (x) => x, mailbox: 'contact@fretgone.com', signed, step: (d) => steps.push(d) });
await vendor(1, false);
assert.equal(steps.length, 0);
await vendor(1, true);
await vendor(1, true);
assert.equal(steps.length, 1);
await vendor(2, true);
assert.equal(steps.length, 2);
console.log('ok: violation-step');
