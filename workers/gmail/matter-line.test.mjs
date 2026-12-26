import assert from 'node:assert/strict';
import { flaw, inOrder, matterLine, sources } from './matter-line.mjs';

const ok = { at: '2026-12-01T10:00:00.000Z', who: 'owner', did: 'letter_sent', sure: 'hard' };
assert.equal(flaw(ok), '');
for (const bad of [{ who: 'ana@x.com' }, { did: 'case_won' }, { did: 'resolved' }, { at: '2026-12-01' }, { sure: 'sure' }, { facts: { from: 'ana@example.com' } }, { facts: { text: 'x'.repeat(200) } }, { to: 'neighbor bob' }]) assert.ok(flaw({ ...ok, ...bad }), JSON.stringify(bad));
assert.equal(flaw({ ...ok, at: '2026-12-01', day: true }), '');
assert.deepEqual(inOrder([{ ...ok, did: 'c', from: 'a' }, { ...ok, did: 'b', at: '2026-12-01', day: true, from: 'a' }, { ...ok, did: 'a', at: '2026-11-30T23:00:00.000Z', from: 'b' }]).map((s) => s.did), ['a', 'b', 'c']);

// 假库：按表名给行。
const tables = {
  escalation_case: [{ stage: 'reminded', created_at: '2026-12-01T10:00:00Z', people: 2, due: '2026-12-15' }],
  case_event: [
    { event: 'reply_received', at: '2026-12-03T09:00:00Z', facts: { auto: true, from: 'office@example.com' } },
    { event: 'reply_received', at: '2026-12-04T09:00:00Z', facts: { addressee: true, kind: 'refused', from: 'board@example.com' } },
    { event: 'follow_due', at: '2026-12-15T09:00:00Z', facts: { replied: true } },
  ],
  funnel_event: [{ vid: 'v1' }],
  path_run: [
    { steps: [{ t: 'user_said', at: '2026-11-01T00:00:00Z' }, { t: 'sent_click', case: 'FG-OTHER', at: '2026-11-01T00:01:00Z' }] },
    { steps: [{ t: 'user_said', at: '2026-12-01T09:50:00Z' }, { t: 'own_letter', at: '2026-12-01T09:51:00Z' }, { t: 'sent_click', case: 'FG-1', at: '2026-12-01T09:55:00Z' }, { t: 'due_step', case: 'FG-1', at: '2026-12-15T09:01:00Z' }] },
  ],
  outbox: [{ event: 'due_step:FG-1', status: 'replied', tried: ['web:v1', 'email:x'], sent_at: ['2026-12-15T09:02:00Z', '2026-12-15T09:12:00Z'], replied_at: '2026-12-16T09:00:00Z' }],
};
const db = async (strings) => { const name = /fretgone\.(\w+)/.exec(strings.join(' '))[1]; return tables[name] ?? []; };
const line = await matterLine(db, 'FG-1', (await sources()).filter((s) => ['letter', 'conversation', 'outbox'].includes(s.name)));
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did}`), ['owner told_us', 'us letter_written', 'owner send_tapped', 'owner letter_sent', 'unknown auto_reply', 'board reply_came', 'us answer_day_came', 'us next_step_given', 'us notice_sent', 'us notice_sent', 'owner spoke_after_notice']);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');

// 一个来源坏了，别的照出。
const broken = await matterLine(db, 'FG-1', [{ name: 'bad', read: async () => { throw new Error('no table'); } }, { name: 'good', read: async () => [ok] }]);
assert.equal(broken.steps.length, 1);
assert.deepEqual(broken.missing, ['bad: no table']);

// 每个来源都有名字、不重名、没有这个案号时给空的。
const all = await sources();
assert.equal(new Set(all.map((s) => s.name)).size, all.length);
for (const s of all) assert.deepEqual(await s.read(async () => [], 'FG-NONE'), [], s.name);
console.log('ok: matter-line', all.map((s) => s.name).join(' '));
