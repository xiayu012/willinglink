import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './court_date.mjs';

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
  court_date: rows('date_set', 'serve', 'ready'),
  filing_ref: [{ created_at: '2026-11-30T10:00:00Z' }],
  court_date_case: [{ owner_email: 'Ana@example.com' }],
  gmail_inbound_email: [
    { sender: 'Ana <ana@example.com>', body: 'DATE January 20, 2027', received_at: '2026-12-01T09:00:00Z' },
    { sender: 'someone@example.com', body: 'DONE', received_at: '2026-12-01T12:00:00Z' },
    { sender: 'ana@example.com', body: 'SERVED', received_at: '2026-12-02T12:00:00Z' },
    { sender: 'ana@example.com', body: 'ORDER 2029-01-20', received_at: '2026-12-04T12:00:00Z' },
    { sender: 'ana@example.com', body: '', received_at: '2026-12-05T12:00:00Z' },
  ],
};
const WANT = ['owner send_tapped hard', 'owner gave_court_date soft', 'us notice_sent hard', 'owner said_papers_served soft', 'us notice_sent hard', 'owner gave_order_end_date soft'];
const line = await matterLine(db(tables), 'abc123', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did} ${s.sure}`), WANT);
assert.ok(!JSON.stringify(line).includes('@'), '线上不带邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
assert.equal(line.steps[1].facts.on, '2027-01-20');
console.log('ok: matter-line/court_date');
