import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './filing-watch.mjs';

// 假库：按表名给行；funnel_event 再按 flow 分。
const db = async (strings) => { const q = strings.join('?'); const name = /fretgone\.(\w+)/.exec(q)[1]; const flow = /flow ?= ?'(\w+)'/.exec(q)?.[1]; return tables[flow ? `${name}:${flow}` : name] ?? []; };
const tables = {
  'funnel_event:letter_ref': [{ vid: 'v1' }],
  path_run: [{ steps: [{ t: 'user_said', at: '2026-11-01T10:00:00Z' }, { t: 'sent_click', case: 'abc123', at: '2026-11-01T10:05:00Z' }] }],
  'funnel_event:filing_watch': [
    { id: 7, ref: 'asked', created_at: '2026-11-01T10:00:20Z', detail: JSON.stringify({ kind: 'hearing_before', date: '2026-12-01' }) },
    { id: 8, ref: 'waiting', created_at: '2026-11-01T10:00:20Z', detail: JSON.stringify({ kind: 'hearing_after', date: '2026-12-01' }) },
    { id: 9, ref: 'waiting', created_at: '2026-11-20T10:00:00Z', detail: JSON.stringify({ kind: 'court', date: '2026-11-19' }) },
  ],
};
const line = await matterLine(db, 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), ['owner said_hearing_date soft']);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.equal(line.steps[0].facts.day, '2026-12-01');
tables.outbox = [{ tried: ['web:v1'], sent_at: ['2026-11-28T16:00:00Z'], replied_at: '2026-11-29T16:00:00Z' }];
tables['funnel_event:filing_watch'].splice(1);
assert.deepEqual((await matterLine(db, 'abc123', [source])).steps.map((s) => s.did), ['said_hearing_date', 'date_reminder_sent', 'spoke_after_notice']);
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line filing-watch');
