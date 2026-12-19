// 需求 #10（demo1213）：开关 fr_10_automatic_follow_up 打开时，董事会两天没回紧急维修的请求就再发一次，最多两次。默认关。
import assert from 'node:assert/strict';
import { FEATURE_DEFAULTS } from './self-serve.mjs';
import { BOARD_FOLLOW_UP_FEATURE, BOARD_FOLLOW_UP_MAX, boardLinkEmail, boardReminderClock, boardReminderEmail, boardReminderToOrganizer, pendingBoardRequest } from './emergency-repair.mjs';

assert.equal(BOARD_FOLLOW_UP_FEATURE, 'fr_10_automatic_follow_up');
assert.equal(FEATURE_DEFAULTS.fr_10_automatic_follow_up, false);
assert.equal(BOARD_FOLLOW_UP_MAX, 2);

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-12-19T12:00:00Z');
const ago = (days) => new Date(NOW - days * DAY);

const pat = { email: 'pat@example.com', name: 'Pat Kim', position: 1, vote: null, form_token: 'tok-pat' };
const lee = { email: 'lee@example.com', name: 'Lee Park', position: 2, vote: null, form_token: 'tok-lee' };
const basePlan = { reference: 'demo1213', organizer_email: 'owner@example.com', community: 'Maple Court', status: 'proposed', vendors: [], created_at: ago(3) };

// 卡在哪一步，就再发哪一封
{
  const r = pendingBoardRequest(basePlan, [pat, lee]);
  assert.equal(r.kind, 'approve');
  assert.deepEqual(r.to.map(d => d.email), ['pat@example.com', 'lee@example.com']);
  // 有人回了 NO：董事会已经回答了，不催
  assert.equal(pendingBoardRequest(basePlan, [{ ...pat, vote: 'no' }, lee]), null);
  // 同意了但缺修理公司：只在当时问过之后才催
  const approved = [{ ...pat, vote: 'approve' }, lee];
  assert.equal(pendingBoardRequest(basePlan, approved), null);
  assert.equal(pendingBoardRequest(basePlan, approved, { events: [{ step: 'asked_vendor', created_at: ago(2.5) }] }).kind, 'vendor');
  const withVendor = { ...basePlan, vendors: ['Plumbing: Harbor Plumbing, 410-555-0199, dispatch@harbor.test'] };
  assert.equal(pendingBoardRequest(withVendor, approved, { events: [{ step: 'asked_owners', created_at: ago(2.5) }] }).kind, 'owners');
  assert.equal(pendingBoardRequest(withVendor, approved, { owners: 3 }), null);
  assert.equal(pendingBoardRequest({ ...basePlan, status: 'active' }, [pat]), null);
}

// 信：和原请求一样，主题加 Reminder；短句、没有方括号占位
{
  const m = boardReminderEmail('demo1213', pat, 'approve');
  const orig = boardLinkEmail('demo1213', pat.name, pat.form_token, { email: pat.email });
  assert.equal(m.subject, `Reminder: ${orig.subject}`);
  assert.equal(m.body, orig.body);
  assert.match(m.body, /\/board\/tok-pat/);
  assert.match(boardReminderEmail('demo1213', pat, 'vendor').body, /which repair company/);
  for (const kind of ['approve', 'vendor', 'owners']) for (const last of [false, true]) {
    const o = boardReminderToOrganizer('demo1213', kind, last);
    assert.match(o.subject, /\[FG-EP-demo1213\]$/);
    assert.doesNotMatch(o.body, /\[|\]/);
    for (const s of o.body.split(/(?<=\.)\s+/)) assert.ok(s.split(/\s+/).length <= 14, s);
  }
}

function fakeDb({ enabled = [], plans = [basePlan], directors = [pat, lee], events = [], owners = 0 } = {}) {
  const log = [...events];
  const featureReads = [];
  const db = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('select enabled from fretgone.community_feature')) {
      featureReads.push(`${v[0]}:${v[1]}`);
      return Promise.resolve(enabled.includes(`${v[0]}:${v[1]}`) ? [{ enabled: true }] : []);
    }
    if (q.startsWith('select * from fretgone.emergency_plan where status')) return Promise.resolve(plans);
    if (q.startsWith('select email, name, phone, position, vote')) return Promise.resolve(directors);
    if (q.startsWith('select step, detail, created_at from fretgone.funnel_event')) return Promise.resolve(log.filter(e => e.ref === v[0]));
    if (q.startsWith('select count(*)::int as n from fretgone.emergency_owner')) return Promise.resolve([{ n: owners }]);
    if (q.startsWith("insert into fretgone.funnel_event (flow, step, ref, detail) select 'emergency_plan', 'board_reminder'")) {
      const [ref, kind, , , expected] = v;
      const have = log.filter(e => e.ref === ref && e.step === 'board_reminder' && e.detail === kind).length;
      if (have !== expected) return Promise.resolve([]);
      log.push({ ref, step: 'board_reminder', detail: kind, created_at: new Date(NOW) });
      return Promise.resolve([{ id: log.length }]);
    }
    throw new Error(`unexpected query: ${q}`);
  };
  return { db, log, featureReads };
}

const run = async (f, now = NOW) => {
  const sent = [];
  await boardReminderClock({ sql: f.db, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); }, now });
  return sent;
};

// 开关关着（默认）：什么都不发，也不记
{
  const f = fakeDb();
  assert.deepEqual(await run(f), []);
  assert.equal(f.log.length, 0);
  assert.ok(f.featureReads.includes('demo1213:fr_10_automatic_follow_up'));
}

// 别的小区开了，这个小区没开：照旧
{
  const f = fakeDb({ enabled: ['other1234:fr_10_automatic_follow_up'] });
  assert.deepEqual(await run(f), []);
}

// 查库出错就当没开
{
  const f = fakeDb();
  const broken = (strings, ...v) => (strings.join('?').includes('community_feature') ? Promise.reject(new Error('db down')) : f.db(strings, ...v));
  const sent = [];
  await boardReminderClock({ sql: broken, sendPlain: async (to, mail) => { sent.push(to); }, now: NOW });
  assert.deepEqual(sent, []);
}

// 开着：三天没人回 → 两位董事各收同一封请求，业主收一句
{
  const f = fakeDb({ enabled: ['demo1213:fr_10_automatic_follow_up'] });
  const sent = await run(f);
  assert.deepEqual(sent.map(s => s.to), ['pat@example.com', 'lee@example.com', 'owner@example.com']);
  assert.match(sent[0].subject, /^Reminder: Emergency repairs: review and approve \[FG-EP-demo1213\]$/);
  assert.match(sent[0].body, /tok-pat/);
  assert.match(sent[1].body, /tok-lee/);
  assert.match(sent[2].body, /We sent them your request again\./);
  assert.match(sent[2].body, /once more/);
  // 同一时刻再跑：不重发
  assert.deepEqual(await run(f), []);
  // 一天后：还不到两天，不发
  assert.deepEqual(await run(f, NOW + DAY), []);
  // 两天后：第二次，也是最后一次
  const second = await run(f, NOW + 2 * DAY + 1000);
  assert.equal(second.length, 3);
  assert.match(second[2].body, /This was the last reminder\./);
  // 之后再也不发
  assert.deepEqual(await run(f, NOW + 30 * DAY), []);
}

// 只发给还没表态的董事
{
  const f = fakeDb({ enabled: ['demo1213:fr_10_automatic_follow_up'], directors: [pat, { ...lee, form_token: null }] });
  const sent = await run(f);
  assert.deepEqual(sent.map(s => s.to), ['pat@example.com', 'owner@example.com']);
}

// 有董事回了 NO：不催
{
  const f = fakeDb({ enabled: ['demo1213:fr_10_automatic_follow_up'], directors: [{ ...pat, vote: 'no' }, lee] });
  assert.deepEqual(await run(f), []);
}

// 同意了、我们一天前才问修理公司：还不催；三天前问的：再问一次同一封
{
  const directors = [{ ...pat, vote: 'approve' }, lee];
  const fresh = fakeDb({ enabled: ['demo1213:fr_10_automatic_follow_up'], directors, events: [{ ref: 'demo1213', step: 'asked_vendor', created_at: ago(1) }] });
  assert.deepEqual(await run(fresh), []);
  const old = fakeDb({ enabled: ['demo1213:fr_10_automatic_follow_up'], directors, events: [{ ref: 'demo1213', step: 'asked_vendor', created_at: ago(3) }] });
  const sent = await run(old);
  assert.deepEqual(sent.map(s => s.to), ['pat@example.com', 'lee@example.com', 'owner@example.com']);
  assert.match(sent[0].subject, /^Reminder: Add your repair company/);
  assert.match(sent[2].body, /have not added a repair company yet/);
}

// 发起人自己就是董事：不另发业主副本
{
  const f = fakeDb({ enabled: ['demo1213:fr_10_automatic_follow_up'], plans: [{ ...basePlan, organizer_email: 'pat@example.com' }] });
  const sent = await run(f);
  assert.deepEqual(sent.map(s => s.to), ['pat@example.com', 'lee@example.com']);
}

console.log('board-follow-up-10 tests passed');
