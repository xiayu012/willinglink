import assert from 'node:assert/strict';
import { dropoffClock } from './dropoff.mjs';
const alerts = [];
const sql = (strings, ...v) => {
  const q = strings.join('?');
  if (q.includes('insert into fretgone.funnel_alert')) { alerts.push(`${v[0]}:${v[1]}`); return Promise.resolve([]); }
  if (q.includes("step in ('state_chosen'")) return Promise.resolve([{ ref: 'aa11', detail: 'repair' }]);
  if (q.includes("step = 'draft_click'")) return Promise.resolve([{ ref: 'bb22', detail: 'ev_charger' }]);
  if (q.includes("status = 'proposed'")) return Promise.resolve([{ ref: 'cc33' }]);
  if (q.includes("step = 'corrected' and created_at")) return Promise.resolve([{ ref: '7' }]);
  if (q.includes("r.status in ('received', 'understood')")) return Promise.resolve([{ ref: '8', detail: 'understood' }]);
  throw new Error(q);
};
await dropoffClock({ sql });
assert.deepEqual(alerts, ['opened_not_drafted:aa11', 'drafted_not_sent:bb22', 'plan_stalled:cc33', 'corrected_twice:7', 'left_mid_request:8']);
console.log('dropoff tests passed');
