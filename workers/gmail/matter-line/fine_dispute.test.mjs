import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './fine_dispute.mjs';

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
  fine_dispute: rows('letter_emailed', 'draft_click', 'reply_sent', 'followup_emailed', 'reply_hearing', 'hearing_reminded', 'state_chosen', 'reply_done'),
  fine_dispute_case: [{ sent: '2026-12-03', hearing: '2026-12-20' }],
};
const WANT = ['us letter_written hard', 'owner send_tapped hard', 'owner letter_sent soft', 'us notice_sent hard', 'owner gave_hearing_date soft', 'us notice_sent hard', 'owner reported_back soft'];
const line = await matterLine(db(tables), 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), WANT);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
assert.equal(line.steps[2].facts.on, '2026-12-03');
assert.equal(line.steps[4].facts.on, '2026-12-20');
console.log('ok: matter-line/fine_dispute');
