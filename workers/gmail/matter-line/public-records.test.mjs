import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './public-records.mjs';

// 假库：按表名给行；funnel_event 再按 flow 分。
const db = async (strings) => { const q = strings.join('?'); const name = /fretgone\.(\w+)/.exec(q)[1]; const flow = /flow ?= ?'(\w+)'/.exec(q)?.[1]; return tables[flow ? `${name}:${flow}` : name] ?? []; };
const tables = {
  public_records_case: [{ sent: '2026-11-02', facts: { wrote: { from: 'clerk@example.gov', on: '2026-11-05' } } }],
  'funnel_event:public_records': [{ step: 'letter_asked', created_at: '2026-11-02T10:00:00Z' }, { step: 'mail_late', created_at: '2026-11-20T10:00:00Z' }, { step: 'noreply', created_at: '2026-11-21T10:00:00Z' }],
};
const line = await matterLine(db, 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), ['owner request_sent mid', 'office wrote_on_the_thread mid', 'us reminder_mail_sent hard', 'owner said_no_answer soft']);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line public-records');
