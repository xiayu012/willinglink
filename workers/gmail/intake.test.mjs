import assert from 'node:assert/strict';
import { cleanItems, dailyReview, recordIntake, sortIntake } from './intake.mjs';

assert.deepEqual(cleanItems({ items: [{ kind: 'new_request', summary: 'x' }, { kind: 'nope' }] }), [{ kind: 'new_request', summary: 'x' }]);
assert.equal(cleanItems(null)[0].kind, 'other');
await recordIntake(() => { throw new Error('down'); }, { channel: 'sms', text: 'hi' }); // 出错不影响调用方

const log = [];
const sql = (s, ...v) => {
  const q = s.join('?');
  if (q.includes("status = 'new'")) return Promise.resolve([{ id: 1, channel: 'web_chat', body: 'leak and please add dark mode' }]);
  if (q.includes('insert into fretgone.intake_review')) return Promise.resolve([{ day: v[0] }]);
  if (q.includes('select id, channel, sender')) return Promise.resolve([{ id: 1, channel: 'web_chat', body: 'x' }]);
  log.push([q.slice(0, 40), v]);
  return Promise.resolve([]);
};
const reply = (o) => async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: '```json\n' + JSON.stringify(o) + '\n```' } }] }) });
const urgent = [];
await sortIntake(sql, { apiKey: 'k', request: reply({ items: [{ kind: 'emergency', summary: '漏水' }, { kind: 'new_request', summary: '深色' }] }), onEmergency: async (m) => urgent.push(m.id) });
assert.equal(log.filter(([q]) => q.includes('intake_item')).length, 2);
assert.deepEqual(urgent, [1]);
assert.deepEqual(await dailyReview(sql, { apiKey: 'k', request: reply({ findings: [{ type: 'missed' }] }), now: new Date('2026-12-12T16:00:00Z') }), [{ type: 'missed' }]);
assert.equal(await dailyReview(sql, { apiKey: 'k', now: new Date('2026-12-12T12:00:00Z') }), null); // 7 点前不跑
console.log('intake tests passed');
