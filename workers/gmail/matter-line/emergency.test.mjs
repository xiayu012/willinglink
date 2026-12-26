import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './emergency.mjs';

const tables = {
  emergency_report: [{ number: 1, created_at: '2026-12-01T10:00:00Z', confirmed_at: '2026-12-01T10:20:00Z', confirmed_via: 'phone', taken_at: null, escalated_at: null, closed_at: '2026-12-02T10:00:00Z', owner_told_at: '2026-12-01T10:25:00Z', cost: 300 }],
  funnel_event: [{ step: 'dispatched', detail: '1', created_at: '2026-12-01T10:00:30Z' }, { step: 'closed', detail: '300', created_at: '2026-12-02T10:00:00Z' }],
  emergency_alert: [{ report_number: 1, role: 'vendor', texted_at: '2026-12-01T10:01:00Z' }],
  emergency_call: [
    { report_number: 1, role: 'vendor', status: 'answered', result: 'accepted', created_at: '2026-12-01T10:02:00Z', finished_at: '2026-12-01T10:19:00Z' },
    { report_number: 1, role: 'director', status: 'failed', result: 'error for +15550100', created_at: '2026-12-01T10:03:00Z', finished_at: null },
  ],
};
const db = async (strings) => tables[/fretgone\.(\w+)/.exec(strings.join(' '))[1]] ?? [];
const line = await matterLine(db, 'plan1', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did}`), ['owner repair_reported', 'us vendor_asked', 'us text_sent', 'us call_placed', 'us call_not_placed', 'us call_ended', 'other vendor_accepted', 'us owner_told', 'unknown marked_done']);
assert.equal(line.steps.at(-1).facts.cost, 300);
assert.ok(!JSON.stringify(line).includes('5550100'), '不带报错原文');
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line emergency');
