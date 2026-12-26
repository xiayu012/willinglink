import assert from 'node:assert/strict';
import { flaw, inOrder } from '../matter-line.mjs';
import { source } from './special-assessment.mjs';

const tables = {
  special_assessment: [{ created_at: '2026-12-01T10:00:00Z' }],
  special_assessment_letter: [{ id: 'l1', kind: 'notice', sent_at: '2026-12-02T10:00:00Z' }, { id: 'l2', kind: 'failed', sent_at: '2026-12-20T10:00:00Z' }],
  special_assessment_mail: [{ letter_id: 'l1', status: 'sent', n: 8 }, { letter_id: 'l1', status: 'paper', n: 2 }],
  special_assessment_vote: [{ yes: true, counted: false, method: 'plan', at: '2026-12-03T10:00:00Z' }, { yes: false, counted: true, method: 'paper', at: '2026-12-10T10:00:00Z' }],
  special_assessment_money: [{ amount: '-50', at: '2026-12-21T10:00:00Z' }],
  special_assessment_event: [{ kind: 'sent', at: '2026-12-02T10:00:00Z', text: 'x' }, { kind: 'answer:p1', at: '2026-12-04T10:00:00Z', text: 'Ana' }, { kind: 'email', at: '2026-12-05T10:00:00Z', text: 'Ana writes' }, { kind: 'result', at: '2026-12-19T10:00:00Z', text: 'does not go ahead' }],
};
const db = async (s) => tables[/fretgone\.(\w+)/.exec(s.join(' '))[1]] ?? [];
const steps = await source.read(db, 'SA-1');
for (const s of steps) assert.equal(flaw(s), '', JSON.stringify(s));
assert.deepEqual(inOrder(steps).map((s) => `${s.who} ${s.did}`), ['board assessment_drafted', 'board letter_approved', 'owner said_plan_to_vote', 'board answered_owner', 'owner email_came', 'board vote_recorded', 'board vote_closed', 'board letter_approved', 'board entry_reversed']);
assert.deepEqual(steps[1].facts, { kind: 'notice', sent: 8, paper: 2 });
assert.ok(!/Ana|fail|go ahead/.test(JSON.stringify(steps)));
assert.deepEqual(await source.read(async () => [], 'SA-NONE'), []);
console.log('ok: matter-line special-assessment');
