import assert from 'node:assert/strict';
import { flaw, inOrder } from '../matter-line.mjs';
import { source } from './board-consent.mjs';

const tables = {
  board_consent: [{ stage: 'done', created_at: '2026-12-01T10:00:00Z', sent_at: '2026-12-01T11:00:00Z', settled_at: '2026-12-03T10:00:00Z', closed_at: '2026-12-03T10:00:00Z', hoa_name: 'Oak Court' }],
  board_consent_person: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }],
  board_consent_item: [{ id: 'i1', n: 1, decided_at: '2026-12-03T10:00:00Z' }],
  board_consent_answer: [{ item_id: 'i1', phase: 'sign', answer: 'yes', at: '2026-12-02T10:00:00Z', signed_name: 'Ana Ruiz' }],
};
const db = async (s) => tables[/fretgone\.(\w+)/.exec(s.join(' '))[1]] ?? [];
const steps = await source.read(db, 'BC-1');
for (const s of steps) assert.equal(flaw(s), '', JSON.stringify(s));
assert.deepEqual(inOrder(steps).map((s) => `${s.who} ${s.did}`), ['board consent_drafted', 'board consent_sent', 'board signed_item', 'us item_closed', 'us signing_closed', 'us consent_closed']);
assert.deepEqual(steps[1].facts, { directors: 3, items: 1 });
assert.ok(!/Ana|Oak/.test(JSON.stringify(steps)));
assert.deepEqual(await source.read(async () => [], 'BC-NONE'), []);
console.log('ok: matter-line board-consent');
