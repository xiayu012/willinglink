import assert from 'node:assert/strict';
import { matterLine } from '../matter-line.mjs';
import { source } from './group.mjs';

const tables = {
  group_case: [{ created_at: '2026-12-01T10:00:00Z', people: 3, due: '2026-12-08' }],
  group_reply: [{ answer: 'yes', received_at: '2026-12-02T10:00:00Z' }],
  funnel_event: [{ created_at: '2026-12-08T09:00:00Z' }],
};
const db = async (strings) => tables[/fretgone\.(\w+)/.exec(strings.join(' '))[1]] ?? [];
const line = await matterLine(db, 'abcdef', [source]);
assert.deepEqual(line.missing, []);
assert.deepEqual(line.steps.map((s) => `${s.who} ${s.did}`), ['owner neighbors_invited', 'owner neighbor_replied', 'us count_sent']);
assert.deepEqual(await source.read(async () => [], 'none'), []);
console.log('ok: matter-line group');
