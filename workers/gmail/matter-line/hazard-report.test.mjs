import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './hazard-report.mjs';

// 假库：按表名给行；funnel_event 再按 flow 分。
const db = async (strings) => { const q = strings.join('?'); const name = /fretgone\.(\w+)/.exec(q)[1]; const flow = /flow ?= ?'(\w+)'/.exec(q)?.[1]; return tables[flow ? `${name}:${flow}` : name] ?? []; };
const tables = {
  hazard_report: [{ kind: 'mold', filed: '2026-11-01', due: '2026-11-15' }],
  'funnel_event:report_hazard': [{ step: 'filed', created_at: '2026-11-01T10:00:00Z' }, { step: 'number', created_at: '2026-11-04T10:00:00Z' }, { step: 'answer', created_at: '2026-11-16T10:00:00Z' }, { step: 'nothing', created_at: '2026-11-17T10:00:00Z' }],
};
const line = await matterLine(db, 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), ['owner report_filed mid', 'us asked_about_answer hard', 'owner said_no_answer soft']);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line hazard-report');
