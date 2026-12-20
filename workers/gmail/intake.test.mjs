import assert from 'node:assert/strict';
import { alertUrgent, communityFor, dailyReview, recordIntake } from './intake.mjs';

await recordIntake(() => { throw new Error('down'); }, { channel: 'sms', text: 'hi' }); // 出错不影响调用方

const log = [];
let reviewRows = [{ id: 1, channel: 'email', sender: 'jane.owner@gmail.com', body: 'x' }];
const sql = (s, ...v) => {
  const q = s.join('?');
  if (q.includes("status = 'new'")) return Promise.resolve([{ id: 1, channel: 'web_chat', body: 'there is a leak and water is coming through the ceiling' }]);
  if (q.includes('insert into fretgone.intake_review')) return Promise.resolve([{ day: v[0] }]);
  if (q.includes('select id, channel, sender')) return Promise.resolve(reviewRows);
  log.push([q.slice(0, 40), v]);
  return Promise.resolve([]);
};
const reply = (o) => async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: '```json\n' + JSON.stringify(o) + '\n```' } }] }) });
const urgent = [];
await alertUrgent(sql, { onEmergency: async (m) => urgent.push(m.id) });
assert.deepEqual(urgent, [1]);
assert.ok(log.some(([q]) => q.includes('update fretgone.intake_message')));
assert.deepEqual(await dailyReview(sql, { apiKey: 'k', request: reply({ findings: [{ type: 'missed' }] }), now: new Date('2026-12-12T16:00:00Z') }), [{ type: 'missed' }]);
assert.equal(await dailyReview(sql, { apiKey: 'k', now: new Date('2026-12-12T12:00:00Z') }), null); // 7 点前不跑
// 网页聊天里没被认成“真人”的话（没编号、或编号属于我们自己的测试）不进通读：不调模型，结果是空
reviewRows = [{ id: 2, channel: 'web_chat', sender: '', body: 'a story I made up while testing' }, { id: 3, channel: 'web_chat', sender: 'vid:aaaaaaaa', body: 'another one' }];
let asked = 0;
assert.deepEqual(await dailyReview(sql, { apiKey: 'k', request: async () => { asked++; return reply({ findings: [{ type: 'missed' }] })(); }, now: new Date('2026-12-13T16:00:00Z') }), []);
assert.equal(asked, 0);
{
  const db = (s, ...v) => {
    const q = s.join('?');
    if (q.includes('select p.reference')) return Promise.resolve(v[0] === 'dana@x.com' ? [{ reference: 'c1' }] : []);
    if (q.includes('gmail_inbound_email')) return Promise.resolve(v[0] === '%owner@z.com%' ? [{ ok: 1 }] : []);
    return Promise.resolve([]);
  };
  assert.equal(await communityFor(db, 'Dana@x.com'), 'c1');
  assert.match(await communityFor(db, 'owner@z.com'), /^u_[0-9a-f]{12}$/); // 用过别的功能的业主
  assert.equal(await communityFor(db, 'who@y.com'), null); // 从没用过
}
console.log('intake tests passed');
