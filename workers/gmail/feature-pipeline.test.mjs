import assert from 'node:assert/strict';
import { dispatchBuild, featureKey, featureRequestClock, featureRequestReference, handleFeatureRequestReply, isYes, understandRequest, understandingEmail } from './feature-pipeline.mjs';

assert.equal(featureRequestReference('Re: Is this what you want? [FG-FR-42]'), 42);
assert.equal(featureRequestReference('Emergency [FG-EM-ab12cd34]'), null);
assert.equal(featureKey(42, 'Monthly repair bill!'), 'fr_42_monthly_repair_bill');
assert.equal(featureKey(7, ''), 'fr_7');
assert.ok(isYes('Yes please'));
assert.ok(!isYes('Not quite, weekly instead'));
assert.match(understandingEmail(42, 'You want a monthly bill.').body, /^Here is what we understood:\n\nYou want a monthly bill\.\n\nReply YES/);

// 模型调用：解析 JSON、不认识的种类当成不是需求
{
  const fake = (out) => async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(out) } }] }) });
  const u = await understandRequest({ text: 'monthly bill please', community: 'c1', apiKey: 'k', request: fake({ kind: 'feature', understanding: 'You want a monthly bill.', slug: 'monthly bill' }) });
  assert.deepEqual(u, { kind: 'feature', understanding: 'You want a monthly bill.', slug: 'monthly bill' });
  assert.equal((await understandRequest({ text: 'x', community: 'c1', apiKey: 'k', request: fake({ kind: 'hack' }) })).kind, 'not_a_request');
  await assert.rejects(understandRequest({ text: 'x', community: 'c1', apiKey: '' }), /missing_ai_gateway_key/);
}

// 派发：没有 token 不派；有 token 调 GitHub dispatches
{
  assert.equal(await dispatchBuild({ id: 1 }, { token: '' }), false);
  let call;
  const ok = await dispatchBuild({ id: 1, community: 'c1', feature: 'fr_1', understanding: 'u' }, { token: 't', request: async (url, init) => { call = { url, init }; return { status: 204 }; } });
  assert.equal(ok, true);
  assert.match(call.url, /\/repos\/xiayu012\/willinglink\/dispatches$/);
  assert.equal(JSON.parse(call.init.body).event_type, 'feature-request');
}

// 流水线：received → understood（发确认信）→ YES → confirmed → building
{
  const rows = new Map([[5, { id: 5, community: 'c1', requester: 'dana@x.com', original_text: 'monthly bill please', status: 'received', feature: null }]]);
  const events = [];
  const sql = (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes('insert into fretgone.funnel_event')) { events.push(v[0]); return Promise.resolve([]); }
    if (q.includes("status in ('understood', 'live')")) return Promise.resolve([]);
    if (q.includes('set original_text')) { Object.assign(rows.get(v[1]), { original_text: v[0], status: 'received' }); return Promise.resolve([]); }
    if (q.includes("where status = 'received'")) return Promise.resolve([...rows.values()].filter(r => r.status === 'received'));
    if (q.includes("where status = 'confirmed'")) return Promise.resolve([...rows.values()].filter(r => r.status === 'confirmed'));
    if (q.includes("set status = 'understood'")) { Object.assign(rows.get(v[2]), { status: 'understood', understanding: v[0], feature: v[1] }); return Promise.resolve([]); }
    if (q.includes("set status = 'confirmed'")) { rows.get(v[0]).status = 'confirmed'; return Promise.resolve([]); }
    if (q.includes("set status = 'building'")) { rows.get(v[0]).status = 'building'; return Promise.resolve([]); }
    if (q.includes('select * from fretgone.feature_request where id')) return Promise.resolve([rows.get(v[0])]);
    if (q.includes("set status = ${")) { rows.get(v[1]).status = v[0]; return Promise.resolve([]); }
    throw new Error(q);
  };
  const out = [];
  const sendPlain = async (to, m) => out.push({ to, ...m });
  const understand = async () => ({ kind: 'feature', understanding: 'You want a monthly bill.', slug: 'monthly bill' });
  let dispatched = 0;
  const dispatch = async () => { dispatched++; return true; };
  await featureRequestClock({ sql, sendPlain, understand, dispatch });
  assert.equal(rows.get(5).status, 'understood');
  assert.equal(rows.get(5).feature, 'fr_5_monthly_bill');
  assert.match(out[0].subject, /Is this what you want\? \[FG-FR-5\]/);
  await handleFeatureRequestReply({ id: 5, sender: 'someone@else.com', text: 'YES' }, { db: sql, sendPlain });
  assert.equal(rows.get(5).status, 'understood'); // 只认提要求的人
  await handleFeatureRequestReply({ id: 5, sender: 'dana@x.com', text: 'YES' }, { db: sql, sendPlain });
  assert.equal(rows.get(5).status, 'confirmed');
  await featureRequestClock({ sql, sendPlain, understand, dispatch });
  assert.equal(rows.get(5).status, 'building');
  assert.equal(dispatched, 1);
  // 埋点：每一步都记了；被拒的人的 YES 不算
  assert.deepEqual(events, ['understood', 'confirmed', 'dispatched']);
  // 对「理解」回修改意见 = 不满意信号 corrected
  rows.get(5).status = 'understood';
  await handleFeatureRequestReply({ id: 5, sender: 'dana@x.com', text: 'No, weekly instead' }, { db: sql, sendPlain });
  assert.equal(events.at(-1), 'corrected');
  assert.equal(rows.get(5).status, 'received');
}
console.log('feature pipeline tests passed');
