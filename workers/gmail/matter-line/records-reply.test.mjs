import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './records-reply.mjs';

// 假库：按表名给行；funnel_event 再按 flow 分。
const db = async (strings) => { const q = strings.join('?'); const name = /fretgone\.(\w+)/.exec(q)[1]; const flow = /flow ?= ?'(\w+)'/.exec(q)?.[1]; return tables[flow ? `${name}:${flow}` : name] ?? []; };
const tables = {
  records_reply_case: [{ received: '2026-11-01', due: '2026-11-15' }],
  'funnel_event:records_reply': [{ step: 'manager_sent', created_at: '2026-11-02T10:00:00Z' }, { step: 'answer_sent', created_at: '2026-11-03T10:00:00Z' }, { step: 'mail_due', created_at: '2026-11-13T10:00:00Z' }],
};
const line = await matterLine(db, 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), ['board request_received mid', 'board preparation_list_sent mid', 'board answer_letter_sent mid', 'us reminder_mail_sent hard']);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line records-reply');
