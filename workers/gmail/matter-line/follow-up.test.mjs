import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './follow-up.mjs';

// 假库：按表名给行；funnel_event 再按 flow 分。
const db = async (strings) => { const q = strings.join('?'); const name = /fretgone\.(\w+)/.exec(q)[1]; const flow = /flow ?= ?'(\w+)'/.exec(q)?.[1]; return tables[flow ? `${name}:${flow}` : name] ?? []; };
const tables = {
  follow_up_case: [{ created_at: '2026-11-01T10:00:00Z', replied_at: null, direct: false }],
  'funnel_event:follow_up': [{ step: 'manager_emailed', created_at: '2026-11-01T10:00:00Z' }, { step: 'closed', created_at: '2026-11-09T10:00:00Z' }],
  follow_up_call: [{ call_sid: null, created_at: '2026-11-03T10:00:00Z' }, { call_sid: 'CA1', result: 'answered', created_at: '2026-11-04T15:00:00Z', finished_at: '2026-11-04T15:02:00Z', owner_told_at: '2026-11-04T15:05:00Z' }],
};
const line = await matterLine(db, 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), ['us request_sent_for_owner hard', 'us call_placed hard', 'us call_ended mid', 'us call_result_sent hard', 'owner said_done soft']);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line follow-up');
