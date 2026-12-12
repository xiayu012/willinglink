// 需求 #3（sim0914a）：推荐信第一次没写够两位董事，业主回信补上董事邮箱 → 继续推荐给董事会。
// 开关 fr_3_emergency_repair_tool 默认关；关着时行为和以前完全一样。
import assert from 'node:assert/strict';
import { directorsFromReply, handleEmergencyPlanMail, needDirectorsEmail } from './emergency-repair.mjs';
import { FEATURE_DEFAULTS } from './self-serve.mjs';

assert.equal(FEATURE_DEFAULTS.fr_3_emergency_repair_tool, false);

// 读董事：正文每行一位 + 收件人，去掉我们自己、发信人、重复
assert.deepEqual(
  directorsFromReply('Pat Kim, pat@example.com, 410-555-0100\nlee@example.com\nThanks!', { sender: 'dana@example.com', recipients: ['contact@fretgone.com', 'dana@example.com', 'ana@example.com', 'pat@example.com'], mailbox: 'contact@fretgone.com' }),
  [
    { email: 'pat@example.com', name: 'Pat Kim', phone: '410-555-0100' },
    { email: 'lee@example.com', name: 'lee', phone: '' },
    { email: 'ana@example.com', name: 'ana', phone: '' },
  ],
);

// 邮件：短句、没有方括号（主题里的编号标签除外）
const ask = needDirectorsEmail('ab12cd34');
assert.match(ask.subject, /\[FG-EP-ab12cd34\]$/);
assert.doesNotMatch(ask.body, /[[\]]/);
assert.match(ask.body, /Reply here with their emails/);

function fakeDb(enabled) {
  const plans = new Map(), directors = [], queries = [];
  const db = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    queries.push(q);
    if (q.startsWith('select enabled from fretgone.community_feature')) {
      return Promise.resolve(enabled === undefined || v[1] !== 'fr_3_emergency_repair_tool' ? [] : [{ enabled }]);
    }
    if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
    if (q.startsWith('insert into fretgone.emergency_plan ')) {
      if (plans.has(v[0])) return Promise.resolve([]);
      plans.set(v[0], { reference: v[0], organizer_email: v[1], community: v[2], cap: v[3], vendors: v[5], definition: v[6], status: v[7] });
      return Promise.resolve([{ reference: v[0] }]);
    }
    if (q.startsWith('select * from fretgone.emergency_plan ')) return Promise.resolve(plans.has(v[0]) ? [{ ...plans.get(v[0]) }] : []);
    if (q.startsWith("update fretgone.emergency_plan set status='proposed'")) {
      const x = plans.get(v[0]);
      if (!x || x.status !== 'incomplete') return Promise.resolve([]);
      x.status = 'proposed';
      return Promise.resolve([{ reference: v[0] }]);
    }
    if (q.startsWith('insert into fretgone.emergency_plan_director')) { directors.push({ reference: v[0], email: v[1], name: v[2], phone: v[3], position: v[4], form_token: v[5], vote: null }); return Promise.resolve([]); }
    if (q.startsWith('select email, name, phone, position, vote')) return Promise.resolve(directors.filter(d => d.reference === v[0]).map(d => ({ ...d })));
    throw new Error(`unexpected query: ${q}`);
  };
  db.array = (a) => a;
  return { db, plans, directors, queries };
}

const opening = { ref: 'sim0914a', subject: 'Emergency repair plan — Maple Court [FG-EP-sim0914a]', body: 'Hi board, please look at this tool.', sender: 'dana@example.com', recipients: ['contact@fretgone.com'] };
const reply = { ref: 'sim0914a', subject: 'Re: Who is on your board? [FG-EP-sim0914a]', body: 'Pat Kim, pat@example.com, 410-555-0100\nLee Chen, lee@example.com', sender: 'dana@example.com', recipients: ['contact@fretgone.com'] };

async function run(enabled) {
  const f = fakeDb(enabled);
  const sent = [];
  const deps = { db: f.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, letterDeps: { apiKey: '' }, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } };
  await handleEmergencyPlanMail(opening, deps);
  const first = sent.splice(0);
  await handleEmergencyPlanMail(reply, deps);
  return { f, first, second: sent.splice(0), deps, sent };
}

// 开关关（默认 / 显式关）：和以前一样——回「缺两位董事」，回信补董事不理
for (const enabled of [undefined, false]) {
  const { f, first, second } = await run(enabled);
  assert.equal(first.length, 1);
  assert.match(first[0].body, /two directors with email addresses/);
  assert.equal(second.length, 0);
  assert.equal(f.plans.get('sim0914a').status, 'incomplete');
  assert.equal(f.directors.length, 0);
}

// 开关开：先请业主回信写董事，回信后给每位董事发链接，业主收到「董事会收到了」
{
  const { f, first, second, deps, sent } = await run(true);
  assert.equal(first.length, 1);
  assert.equal(first[0].to, 'dana@example.com');
  assert.match(first[0].subject, /Who is on your board\?/);
  assert.deepEqual(second.map(m => m.to), ['dana@example.com', 'pat@example.com', 'lee@example.com']);
  assert.match(second[0].body, /Your board has the plan/);
  assert.match(second[1].subject, /review and approve/);
  assert.match(second[1].body, /Hi Pat Kim,/);
  assert.match(second[1].body, /\/board\/[0-9a-f]{36}/);
  assert.equal(f.plans.get('sim0914a').status, 'proposed');
  assert.deepEqual(f.directors.map(d => [d.email, d.position]), [['pat@example.com', 1], ['lee@example.com', 2]]);

  // 再回一次不会重复发
  await handleEmergencyPlanMail(reply, deps);
  assert.equal(sent.length, 0);
  assert.equal(f.directors.length, 2);
}

// 开关开、回信里还是不够两位：再请一次，不发给任何董事
{
  const f = fakeDb(true);
  const sent = [];
  const deps = { db: f.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, letterDeps: { apiKey: '' }, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } };
  await handleEmergencyPlanMail(opening, deps);
  sent.length = 0;
  await handleEmergencyPlanMail({ ...reply, body: 'Only pat@example.com for now' }, deps);
  assert.deepEqual(sent.map(m => m.to), ['dana@example.com']);
  assert.match(sent[0].subject, /Who is on your board\?/);
  assert.equal(f.plans.get('sim0914a').status, 'incomplete');
}

// 开关开、但回信的不是发起人：不理，也不查开关
{
  const f = fakeDb(true);
  const sent = [];
  const deps = { db: f.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, letterDeps: { apiKey: '' }, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } };
  await handleEmergencyPlanMail(opening, deps);
  sent.length = 0;
  f.queries.length = 0;
  await handleEmergencyPlanMail({ ...reply, sender: 'stranger@example.com' }, deps);
  assert.equal(sent.length, 0);
  assert.equal(f.plans.get('sim0914a').status, 'incomplete');
  assert.equal(f.queries.some(q => q.includes('community_feature')), false);
}

console.log('emergency-board-recommend tests passed');
