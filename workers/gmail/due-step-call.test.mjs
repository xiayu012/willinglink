import assert from 'node:assert/strict';
import { retryDueSteps } from './due-step-call.mjs';

const asked = [];
let q = '';
const sql = async (s) => { q = s.join('?').replace(/\s+/g, ' '); return [{ step: 'web:v-1', ref: '7' }, { step: 'web:v-2', ref: '9' }]; };
const n = await retryDueSteps({ sql, step: async (d) => { asked.push(d); if (d.id === 7) throw new Error('down'); } });
assert.equal(n, 2);
assert.deepEqual(asked, [{ vid: 'v-1', id: 7 }, { vid: 'v-2', id: 9 }]);
assert.match(q, /d\.ref = 'waiting'.*not exists .*'due_retry'/);
console.log('due step retry ok');
