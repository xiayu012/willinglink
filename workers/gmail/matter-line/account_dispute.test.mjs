import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './account_dispute.mjs';

// 假库：按表名给行；funnel_event 按 flow 分。
const db = (tables) => async (strings, ...values) => {
  const q = strings.join('?');
  const name = /fretgone\.(\w+)/.exec(q)[1];
  if (name !== 'funnel_event') return tables[name] ?? [];
  return tables[/flow = '(\w+)'/.exec(q)?.[1] ?? values[0]] ?? [];
};
const at = (d) => `2026-12-${d}T10:00:00Z`;
const rows = (...steps) => steps.map((step, i) => ({ step, created_at: at(String(i + 1).padStart(2, '0')) }));

const tables = {
  account_dispute: rows('sent_to_board', 'reply_sent', 'reply_bad_date', 'followup_emailed', 'reply_done'),
  account_dispute_case: [{ sent: '2026-12-02' }],
};
const WANT = ['owner letter_sent mid', 'owner letter_sent soft', 'owner replied_to_us soft', 'us notice_sent hard', 'owner reported_back soft'];
const line = await matterLine(db(tables), 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), WANT);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
assert.equal(line.steps[0].facts, undefined);
assert.equal(line.steps[1].facts.on, '2026-12-02');
console.log('ok: matter-line/account_dispute');
