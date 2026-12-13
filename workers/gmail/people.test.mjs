import assert from 'node:assert/strict';
import { peopleClock, resolvePeople } from './people.mjs';

const now = new Date();
const chrome = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) Safari';
const v = (o) => ({ created_at: now, ua: chrome, client: null, vid: null, ip: '1.1.1.1', city: 'Newark', region: 'NJ', country: 'US', ...o });
const team = [{ kind: 'ip', value: '9.9.9.9' }, { kind: 'email', value: 'boss@own.co' }];

const people = resolvePeople({
  team,
  visits: [
    // 真人：打开、动了一下、发了信；首个请求没带编号
    v({}), v({ vid: 'real', client: { kind: 'open' } }), v({ vid: 'real', client: { kind: 'act' } }),
    // 自己人：在家访问过，换到手机网络还认得
    v({ ip: '9.9.9.9', vid: 'mine', client: {} }), v({ ip: '5.5.5.5', vid: 'mine', client: {} }),
    // 爬虫：从不运行页面；冒充旧 iPhone
    v({ ip: '2.2.2.2' }), v({ ip: '3.3.3.3', ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X)', vid: 'fake', client: {} }),
    // 只看一眼
    v({ ip: '4.4.4.4', vid: 'peek', client: { kind: 'open' } }),
    // 自动化浏览器
    v({ ip: '6.6.6.6', vid: 'robot', client: { webdriver: 'true' } }),
  ],
  events: [{ created_at: now, flow: 'account_dispute', step: 'draft_click', ref: 'abc12345', detail: 'New Jersey', vid: 'real' }],
  messages: [
    { created_at: now, channel: 'email', sender: 'Ann <ann@gmail.com>', body: 'Charges [FG-AD-abc12345]\n\nplease review' },
    { created_at: now, channel: 'email', sender: 'boss@own.co', body: 'hi' },
    { created_at: now, channel: 'voice', sender: '+15005550006', body: 'leak' },
  ],
});
const by = Object.fromEntries(people.map((p) => [p.id, p]));
assert.equal(by.real.label, 'human');
assert.deepEqual(by.real.emails, ['ann@gmail.com'], 'the email that carries the draft reference is the same person');
assert.equal(by.real.pages, 3, 'the first request without an id belongs to the same browser');
assert.equal(by.mine.label, 'team');
assert.equal(by.peek.label, 'looked');
assert.equal(by.fake.label, 'bot');
assert.equal(by.robot.label, 'test');
assert.equal(people.filter((p) => p.label === 'bot').length, 2);
assert.equal(people.find((p) => p.emails.includes('boss@own.co')).label, 'team');
assert.equal(people.find((p) => p.phones.includes('+15005550006')).label, 'test');

// 通知：同一个真人一天只发一封
const told = new Set();
const sql = (strings, ...values) => {
  const q = strings.join('?');
  if (q.includes('from fretgone.visit')) return Promise.resolve([v({ vid: 'real', client: { kind: 'act' } })]);
  if (q.includes('insert into fretgone.person_told')) { const k = values.join('|'); if (told.has(k)) return Promise.resolve([]); told.add(k); return Promise.resolve([{ person: values[0] }]); }
  return Promise.resolve([]);
};
const sent = [];
const deps = { sql, mailbox: 'contact@fretgone.com', sendPlain: async (to, m) => sent.push({ to, ...m }) };
assert.equal(await peopleClock(deps), 1);
assert.equal(await peopleClock(deps), 0);
assert.match(sent[0].subject, /Real visitor: Newark, NJ, US/);
// 早先没带编号的点击：靠同一时刻的上报请求认人；访问记录出现之前的只能算认不出
const t = (s) => new Date(Date.UTC(2026, 11, 13, 10, 0, s));
const old = resolvePeople({
  visits: [v({ created_at: t(1), path: '/api/fretgone/event', ip: '8.8.8.8' })],
  events: [{ created_at: t(2), flow: 'repair', step: 'state_chosen', ref: 'zzz12345' }, { created_at: t(50), flow: 'repair', step: 'state_chosen', ref: 'yyy12345' }, { created_at: t(3), flow: 'emergency_report', step: 'dispatched', ref: 'srv12345' }],
});
assert.deepEqual(old.map((p) => p.label).sort(), ['human', 'unknown']);
console.log('people tests passed');
