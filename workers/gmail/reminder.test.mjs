import assert from 'node:assert/strict';
import { reminderClock, reminderWords, setReminder } from './reminder.mjs';

const rows = [], sent = [];
let bound = false;
const sql = async (s, ...v) => {
  const q = s.join('?').replace(/\s+/g, ' ');
  if (q.startsWith('select id, detail')) return rows.filter((r) => r.step === v[0] && r.ref === 'waiting');
  if (q.startsWith('update fretgone.funnel_event set detail')) { rows.find((r) => r.id === v[1]).detail = v[0]; return []; }
  if (q.startsWith('insert into fretgone.funnel_event')) { rows.push({ id: rows.length + 1, step: v[0], ref: 'waiting', detail: v[1] }); return []; }
  if (q.startsWith('select 1 from fretgone.binding')) return bound ? [{}] : [];
  if (q.startsWith('update fretgone.funnel_event set ref')) { const due = rows.filter((r) => r.ref === 'waiting' && JSON.parse(r.detail).on <= v[0]); for (const r of due) r.ref = 'sent'; return due; }
  if (q.startsWith('insert into fretgone.outbox')) { sent.push(v); return []; }
  throw new Error(q);
};
const today = '2026-12-26';
for (const bad of [{ on: 'next Tuesday', about: 'x' }, { on: '2027-02-30', about: 'x' }, { on: today, about: 'x' }, { on: '2040-01-01', about: 'x' }, { on: '2027-01-12', about: ' ' }]) assert.ok((await setReminder(sql, 'web:a', bad, today)).error, JSON.stringify(bad));
assert.equal(rows.length, 0);
assert.deepEqual(await setReminder(sql, 'web:a', { on: '2027-01-11', about: 'Your hearing is tomorrow.' }, today), { set: true, on: '2027-01-11', reaches_them: 'on this page, when they open it' });
bound = true;
assert.equal((await setReminder(sql, 'web:a', { on: '2027-01-11', about: '明天开听证会，带上照片。' }, today)).reaches_them, 'by email');
assert.equal(rows.length, 1, '同一天只留一条，后说的算数');
await setReminder(sql, 'web:b', { on: '2027-01-11', about: 'B' }, today);
assert.equal(await reminderClock({ sql, today: '2027-01-10' }), 0);
assert.equal(await reminderClock({ sql, today: '2027-01-11' }), 2);
assert.equal(await reminderClock({ sql, today: '2027-01-12' }), 0, '只说一次');
assert.deepEqual(sent[0], ['web:a', '今天的提醒：明天开听证会，带上照片。', 'reminder:1']);
assert.equal(reminderWords({ about: 'Call the clerk.' }), 'Your reminder for today: Call the clerk.');
for (let i = 1; i <= 12; i++) await setReminder(sql, 'web:c', { on: `2027-02-${String(i).padStart(2, '0')}`, about: 'x' }, today);
assert.ok((await setReminder(sql, 'web:c', { on: '2027-03-01', about: 'x' }, today)).error);
console.log('ok: reminder');
