import assert from 'node:assert/strict';
import { bridgeRequest, cleanItems, dailyReview, recordIntake, sortIntake } from './intake.mjs';

assert.deepEqual(cleanItems({ items: [{ kind: 'new_request', summary: 'x' }, { kind: 'nope' }] }), [{ kind: 'new_request', summary: 'x' }]);
assert.equal(cleanItems(null)[0].kind, 'other');
await recordIntake(() => { throw new Error('down'); }, { channel: 'sms', text: 'hi' }); // 出错不影响调用方

const log = [];
let reviewRows = [{ id: 1, channel: 'email', sender: 'jane.owner@gmail.com', body: 'x' }];
const sql = (s, ...v) => {
  const q = s.join('?');
  if (q.includes("status = 'new'")) return Promise.resolve([{ id: 1, channel: 'web_chat', body: 'leak and please add dark mode' }]);
  if (q.includes('insert into fretgone.intake_review')) return Promise.resolve([{ day: v[0] }]);
  if (q.includes('select id, channel, sender')) return Promise.resolve(reviewRows);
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
// 网页聊天里没被认成“真人”的话（没编号、或编号属于我们自己的测试）不进通读：不调模型，结果是空
reviewRows = [{ id: 2, channel: 'web_chat', sender: '', body: 'a story I made up while testing' }, { id: 3, channel: 'web_chat', sender: 'vid:aaaaaaaa', body: 'another one' }];
let asked = 0;
assert.deepEqual(await dailyReview(sql, { apiKey: 'k', request: async () => { asked++; return reply({ findings: [{ type: 'missed' }] })(); }, now: new Date('2026-12-13T16:00:00Z') }), []);
assert.equal(asked, 0);
{
  const made = [];
  const db = (s, ...v) => {
    const q = s.join('?');
    if (q.includes('select p.reference')) return Promise.resolve(v[0] === 'dana@x.com' ? [{ reference: 'c1' }] : []);
    if (q.includes('gmail_inbound_email')) return Promise.resolve(v[0] === '%owner@z.com%' ? [{ ok: 1 }] : []);
    if (q.includes('select 1 as ok')) return Promise.resolve(v[0] === 'c1abcd' ? [{ ok: 1 }] : []);
    made.push(v); return Promise.resolve([]);
  };
  const items = [{ kind: 'new_request' }];
  assert.equal(await bridgeRequest(db, { channel: 'email', sender: 'Dana <Dana@x.com>', body: 'please send a monthly bill' }, items), true);
  assert.equal(await bridgeRequest(db, { channel: 'email', sender: 'owner@z.com', body: 'can you remind me' }, items), true); // 用过别的功能的业主
  assert.match(made.at(-1)[0], /^u_[0-9a-f]{12}$/);
  assert.equal(await bridgeRequest(db, { channel: 'email', sender: 'who@y.com', body: 'x' }, items), false); // 从没用过
  assert.equal(await bridgeRequest(db, { channel: 'web_chat', sender: 'dana@x.com', body: 'x' }, items), false);
  assert.equal(await bridgeRequest(db, { channel: 'email', sender: 'dana@x.com', body: 'Emergency repair plan [FG-EP-zz9999] please send a monthly bill' }, items), false); // 功能流程里的信不算需求
  assert.equal(made.length, 2);
}
console.log('intake tests passed');
