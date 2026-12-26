import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './violation.mjs';

const tables = {
  violation_case: [{ created_at: '2026-12-01T10:00:00Z', asked_court: false }],
  violation_person: [{ id: 'b', role: 'board' }, { id: 'o', role: 'owner' }],
  violation_event: [
    { person_id: 'b', kind: 'sent', text: 'Notice ready to print and mail', at: '2026-12-02T10:00:05Z' },
    { person_id: 'o', kind: 'owner', text: 'Asked for a hearing. my secret words', at: '2026-12-03T10:00:00Z' },
    { person_id: 'o', kind: 'email', text: 'write me at a@b.com', at: '2026-12-04T10:00:00Z' },
    { person_id: null, kind: 'sent', text: 'Reminder sent to the owner', at: '2026-12-05T10:00:00Z' },
    { person_id: 'o', kind: 'photo', text: 'Sent a photo of the repair', at: '2026-12-06T10:00:00Z' },
  ],
  violation_outbox: [
    { kind: 'notice', status: 'sent', created_at: '2026-12-02T09:00:00Z', sent_at: '2026-12-02T10:00:00Z', mailed: '2026-12-03' },
    { kind: 'decision', status: 'sent', created_at: '2026-12-09T09:00:00Z', sent_at: '2026-12-09T10:00:00Z', mailed: null },
  ],
  violation_hearing: [{ id: 'h', at: '2026-12-08T18:00:00Z', created_at: '2026-12-04T11:00:00Z', status: 'done', owner_came: true }],
  violation_vote: [{ found: true, fine: true, at: '2026-12-08T18:30:00Z' }],
  violation_money: [{ kind: 'payment', amount: 50, at: '2026-12-10T10:00:00Z' }],
  violation_photo: [{ role: 'owner', purpose: 'fixed', at: '2026-12-06T10:00:00Z' }],
};
const db = async (strings) => tables[/fretgone\.(\w+)/.exec(strings.join(' '))[1]] ?? [];
const line = await matterLine(db, 'abc', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did}`), [
  'board case_opened', 'us letter_drafted', 'us letter_ready_to_print', 'board letter_mailed', 'owner asked_for_hearing', 'owner reply_came', 'board hearing_time_picked', 'us reminder_sent', 'owner photo_added', 'board hearing_held', 'board vote_cast', 'us letter_drafted', 'board letter_sent', 'board payment_recorded',
]);
assert.ok(!/secret|@/.test(JSON.stringify(line)), '不带正文和邮箱');
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line violation');
