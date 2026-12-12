import assert from 'node:assert/strict';
import { last10, ownerChatClean, ownerChatFacts, ownerChatFallback, ownerChatSystem } from './owner-chat.mjs';

const now = new Date('2026-12-12T03:00:00Z').getTime();
const t = (m) => new Date(now - m * 60000).toISOString();
const plan = { community: 'Bay Vista', owner_may_call: false };
const base = { what: 'water leaking under the sink', location: 'Unit 3B', created_at: t(6), vendor_name: "Joe's Plumbing", vendor_phone: '415-555-0142', status: 'dispatched' };

// 刚派出：已发短信、电话在打，没人确认
{
  const f = ownerChatFacts({ report: base, plan, alerts: [{ name: "Joe's Plumbing", texted_at: t(5), called_at: t(3), result: null }], now });
  assert.match(f, /reported: "water leaking under the sink" at Unit 3B, 6 minutes ago/);
  assert.match(f, /dispatched the job to Joe's Plumbing/);
  assert.match(f, /texted Joe's Plumbing 5 minutes ago/);
  assert.match(f, /called Joe's Plumbing 3 minutes ago/);
  assert.match(f, /Nobody has confirmed yet\. We keep trying\./);
  assert.match(f, /may NOT call the repair company; never give out/);
  assert.doesNotMatch(f, /415-555-0142/); // 业主不能自己叫人：号码不进给模型的事实
}
// 修理公司确认了
assert.match(ownerChatFacts({ report: { ...base, status: 'confirmed', confirmed_at: t(1) }, plan, now }), /CONFIRMED the job 1 minute ago/);
// 董事接手
assert.match(ownerChatFacts({ report: { ...base, status: 'taken', taken_at: t(2) }, plan, takenBy: 'Dana Lee', now }), /A director \(Dana Lee\) took over this report 2 minutes ago/);
// 结案
assert.match(ownerChatFacts({ report: { ...base, status: 'closed', closed_at: t(10) }, plan, now }), /The job is CLOSED \(marked fixed 10 minutes ago\)/);
// 董事会允许业主打电话才给号码
assert.match(ownerChatFacts({ report: base, plan: { ...plan, owner_may_call: true }, now }), /allows the owner to call Joe's Plumbing directly: 415-555-0142/);

assert.match(ownerChatSystem(), /Use ONLY the facts given/);
assert.match(ownerChatSystem(), /call 911/);
assert.match(ownerChatSystem(), /Do not mention FretGone/);
assert.equal(ownerChatClean('**Joe** is on the way.\n\n- ok'), 'Joe is on the way. - ok');
assert.equal(ownerChatClean(''), ownerChatFallback);
assert.equal(ownerChatClean('x'.repeat(500)).length, 320);
assert.equal(last10('+14155550101'), '4155550101');
assert.equal(last10('(415) 555-0101'), '4155550101');
console.log('owner chat tests passed');
