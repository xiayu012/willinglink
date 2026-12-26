import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './ev_charger.mjs';

// 假库：按表名给行；funnel_event 按 flow 分。
const db = (tables) => async (strings, ...values) => {
  const q = strings.join('?');
  const name = /fretgone\.(\w+)/.exec(q)[1];
  if (name !== 'funnel_event') return tables[name] ?? [];
  return tables[/flow = '(\w+)'/.exec(q)?.[1] ?? values[0]] ?? [];
};
const at = (d) => `2026-12-${d}T10:00:00Z`;
const rows = (...steps) => steps.map((step, i) => ({ step, created_at: at(String(i + 1).padStart(2, '0')) }));

const tables = { ev_charger: rows('sent_to_board', 'reply_denied') };
const WANT = ['owner letter_sent mid', 'owner reported_back soft'];
const line = await matterLine(db(tables), 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), WANT);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line/ev_charger');
