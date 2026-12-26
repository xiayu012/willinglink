import assert from 'node:assert/strict';
import { flaw, inOrder } from '../matter-line.mjs';
import { source } from './special-meeting.mjs';

const tables = {
  special_meeting_petition: [{ created_at: '2026-12-01T10:00:00Z', mode: 'meeting', organizer_email: 'ana@example.com' }],
  special_meeting_signature: [
    { paper: false, plan: null, signed_at: '2026-12-01T10:05:00Z', proxy_on: null, proxy_copy_at: null },
    { paper: true, plan: 'proxy', signed_at: '2026-12-02T10:00:00Z', proxy_on: '2026-12-02', proxy_copy_at: null },
  ],
  funnel_event: [
    { step: 'invitation_emailed', detail: 'California hoa meeting', created_at: '2026-12-01T10:01:00Z' },
    { step: 'signed', detail: null, created_at: '2026-12-01T10:05:00Z' },
    { step: 'threshold_reached', detail: '5', created_at: '2026-12-03T10:00:00Z' },
    { step: 'reply_send', detail: null, created_at: '2026-12-04T10:00:00Z' },
    { step: 'reply_status', detail: null, created_at: '2026-12-05T10:00:00Z' },
  ],
};
const db = async (s) => tables[/fretgone\.(\w+)/.exec(s.join(' '))[1]] ?? [];
const steps = await source.read(db, 'SM-1');
for (const s of steps) assert.equal(flaw(s), '', JSON.stringify(s));
assert.deepEqual(inOrder(steps).map((s) => `${s.who} ${s.did}`), ['owner petition_started', 'us invite_sent', 'owner signed', 'owner proxy_or_ballot_dated', 'owner paper_entry_recorded', 'us enough_signatures', 'owner asked_us_to_send', 'us delivered_to_board']);
assert.ok(!JSON.stringify(steps).includes('@'));
assert.deepEqual(await source.read(async () => [], 'SM-NONE'), []);
console.log('ok: matter-line special-meeting');
