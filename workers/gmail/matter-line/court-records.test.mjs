import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './court-records.mjs';

// 假库：按表名给行；funnel_event 再按 flow 分。
const db = async (strings) => { const q = strings.join('?'); const name = /fretgone\.(\w+)/.exec(q)[1]; const flow = /flow ?= ?'(\w+)'/.exec(q)?.[1]; return tables[flow ? `${name}:${flow}` : name] ?? []; };
const tables = { court_records_case: [{ stage: 'filing_sent', created_at: '2026-11-01T10:00:00Z', updated_at: '2026-12-10T10:00:00Z', asked: '2026-11-02', final: '2026-11-20' }] };
const line = await matterLine(db, 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), ['us records_packet_sent hard', 'owner records_request_sent soft', 'us final_notice_draft_sent hard', 'us court_papers_sent hard']);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line court-records');
