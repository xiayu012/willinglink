import assert from 'node:assert/strict';
import { buildsFor, dispatchBuild, featureKey, featureRequestClock, featureRequestReference, requestBuild } from './feature-pipeline.mjs';

assert.equal(featureRequestReference('Re: It is live for your community [FG-FR-42]'), 42);
assert.equal(featureRequestReference('Emergency [FG-EM-ab12cd34]'), null);
assert.equal(featureKey(42, 'Monthly repair bill!'), 'fr_42_monthly_repair_bill');
assert.equal(featureKey(7, ''), 'fr_7');

// 派发：没有 token 不派；有 token 调 GitHub dispatches
{
  assert.equal(await dispatchBuild({ id: 1 }, { token: '' }), false);
  let call;
  const ok = await dispatchBuild({ id: 1, community: 'c1', feature: 'fr_1', understanding: 'u' }, { token: 't', request: async (url, init) => { call = { url, init }; return { status: 204 }; } });
  assert.equal(ok, true);
  assert.match(call.url, /\/repos\/xiayu012\/willinglink\/dispatches$/);
  assert.equal(JSON.parse(call.init.body).event_type, 'feature-request');
}

// AI 交来的需求 → 记单（个人信息抹掉）→ 派单；不问确认、不再调模型
{
  const rows = new Map();
  const events = [];
  const sql = (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes('insert into fretgone.funnel_event')) { events.push(v[0]); return Promise.resolve([]); }
    if (q.includes('insert into fretgone.feature_request')) { rows.set(5, { id: 5, community: v[0], requester: v[1], understanding: v[3], status: 'confirmed' }); return Promise.resolve([{ id: 5 }]); }
    if (q.includes('set feature =')) { rows.get(v[1]).feature = v[0]; return Promise.resolve([]); }
    if (q.includes('select understanding, status')) return Promise.resolve([...rows.values()]);
    if (q.includes("status = 'live' and updated_at")) return Promise.resolve([]);
    if (q.includes("where status = 'confirmed'")) return Promise.resolve([...rows.values()].filter(r => r.status === 'confirmed'));
    if (q.includes("set status = 'building'")) { rows.get(v[0]).status = 'building'; return Promise.resolve([]); }
    throw new Error(q);
  };
  const id = await requestBuild(sql, { community: 'c1', requester: 'dana@x.com', request: 'Send a monthly repair bill to sam@x.com, unit 12.', slug: 'monthly bill' });
  assert.equal(id, 5);
  assert.equal(rows.get(5).feature, 'fr_5_monthly_bill');
  assert.doesNotMatch(rows.get(5).understanding, /sam@x\.com|unit 12/);
  let dispatched = 0;
  await featureRequestClock({ sql, dispatch: async () => { dispatched++; return true; } });
  assert.equal(dispatched, 1);
  assert.equal(rows.get(5).status, 'building');
  assert.match(await buildsFor(sql, 'c1'), /^- \(building\) Send a monthly repair bill/);
  assert.deepEqual(events, ['understood', 'dispatched']);
  assert.equal(await requestBuild(sql, { community: 'c1', requester: 'dana@x.com', request: '  ' }), null);
}
console.log('feature pipeline tests passed');
