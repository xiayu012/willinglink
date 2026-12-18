import assert from 'node:assert/strict';
import { resolvePeople } from './people.mjs';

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

// 早先没带编号的点击：靠同一时刻的上报请求认人；访问记录出现之前的只能算认不出
const t = (s) => new Date(Date.UTC(2026, 11, 13, 10, 0, s));
const old = resolvePeople({
  visits: [v({ created_at: t(1), path: '/api/fretgone/event', ip: '8.8.8.8' })],
  events: [{ created_at: t(2), flow: 'repair', step: 'state_chosen', ref: 'zzz12345' }, { created_at: t(50), flow: 'repair', step: 'state_chosen', ref: 'yyy12345' }, { created_at: t(3), flow: 'emergency_report', step: 'dispatched', ref: 'srv12345' }],
});
assert.deepEqual(old.map((p) => p.label).sort(), ['human', 'unknown']);
// 推销信不算真实用户；分类还没跑出来时仍按来信算。
const mail = (spam) => resolvePeople({ messages: [{ created_at: t(1), channel: 'email', sender: 'Sales <sales@vendor.io>', body: 'book a demo', spam }] })[0].label;
assert.equal(mail(true), 'bot');
assert.equal(mail(false), 'human');

// 2026-12-18：同一浏览器编号既是电脑又是手机 = 开发者工具模拟，认成测试；同一出口 IP 上其它"真人"跟着认成自己人，真人在别的 IP 不受影响。
const desk = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140';
const pixel = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/140 Mobile';
const emu = resolvePeople({
  visits: [
    v({ ip: '7.7.7.7', ua: desk, vid: 'dev', client: { kind: 'act' } }), v({ ip: '7.7.7.7', ua: pixel, vid: 'dev', client: { kind: 'act' } }),
    v({ ip: '7.7.7.7', ua: desk, vid: 'dev2', client: { kind: 'act' } }),
    v({ ip: '7.7.7.8', ua: desk, vid: 'stranger', client: { kind: 'act' } }),
  ],
  events: [{ created_at: now, flow: 'open_guide', step: 'draft_open', vid: 'dev2' }, { created_at: now, flow: 'open_guide', step: 'draft_open', vid: 'stranger' }],
});
const emuBy = Object.fromEntries(emu.map((p) => [p.vids[0], p.label]));
assert.deepEqual(emuBy, { dev: 'test', dev2: 'team', stranger: 'human' });
// 带 ?team=1 种下的标记：不管 IP、设备、语言长什么样，直接认成自己人；没带标记的别人不受影响。
const mark = resolvePeople({ visits: [v({ ip: '20.0.0.1', vid: 'tagged', team: '1', client: { kind: 'act' } }), v({ ip: '20.0.0.2', vid: 'plain', client: { kind: 'act' } })], events: [{ created_at: now, flow: 'x', step: 'draft_open', vid: 'tagged' }, { created_at: now, flow: 'x', step: 'draft_open', vid: 'plain' }] });
assert.deepEqual(Object.fromEntries(mark.map((p) => [p.vids[0], p.label])), { tagged: 'team', plain: 'human' });
// 点开我们回信里个人链接（?c=口令）的浏览器，和来信人合成一个人。
const linked = resolvePeople({
  profiles: [{ token: 'tok123456', emails: ['kim@mail.com'] }],
  visits: [v({ ip: '30.0.0.1', vid: 'kimvid', path: '/?c=tok123456', client: { kind: 'act' } })],
  messages: [{ created_at: now, channel: 'email', sender: 'Kim <kim@mail.com>', body: 'hello' }],
});
assert.equal(linked.length, 1);
assert.deepEqual([linked[0].emails, linked[0].vids], [['kim@mail.com'], ['kimvid']]);
console.log('people tests passed');
