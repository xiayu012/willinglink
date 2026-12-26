import assert from 'node:assert/strict';
import { flaw, inOrder } from '../matter-line.mjs';
import { roleOf, source } from './who-handles.mjs';

const tables = {
  who_case: [{ created_at: '2026-12-01T10:00:00Z', sent_at: '2026-12-01T11:00:00Z' }],
  who_person: [
    { id: 'a', part: 'the owner downstairs', starter: true, added_by: null, created_at: '2026-12-01T10:00:00Z', name: 'Ana' },
    { id: 'b', part: 'the association', starter: false, added_by: null, created_at: '2026-12-01T10:00:00Z' },
    { id: 'c', part: 'the leasing company', starter: false, added_by: 'b', created_at: '2026-12-02T12:00:00Z' },
  ],
  who_item: [{ id: 'i1', n: 1, done_at: '2026-12-09T10:00:00Z', done_by: 'c' }],
  who_answer: [{ item_id: 'i1', person_id: 'b', mine: false, by_date: null, at: '2026-12-02T10:00:00Z', note: 'ask Ana' }, { item_id: 'i1', person_id: 'c', mine: true, by_date: '2026-12-10', at: '2026-12-03T10:00:00Z' }],
};
const db = async (s) => tables[/fretgone\.(\w+)/.exec(s.join(' '))[1]] ?? [];
const steps = await source.read(db, 'WH-1');
for (const s of steps) assert.equal(flaw(s), '', JSON.stringify(s));
assert.deepEqual(inOrder(steps).map((s) => `${s.who} ${s.did}`), ['owner list_drafted', 'owner list_sent', 'board said_not_theirs', 'board party_added', 'manager took_item', 'manager item_ticked']);
assert.deepEqual(steps[1].facts, { parties: 1, items: 1 });
assert.equal(roleOf({ part: 'the county inspector', starter: false }), 'office');
assert.ok(!JSON.stringify(steps).includes('Ana'));
assert.deepEqual(await source.read(async () => [], 'WH-NONE'), []);
console.log('ok: matter-line who-handles');
