import assert from 'node:assert/strict';
import { evAck, evClock, evDueEmail, evLetter, evReference, evRule, handleEvMail, parseEvReply, parseEvSubject } from './ev-charger.mjs';

// 州法规则（只写读过原文的州）
assert.equal(evRule('California', 'condo', 'assigned').deemed, true);
assert.equal(evRule('California', 'condo', 'assigned').days, 60);
assert.match(evRule('California', 'hoa', 'common').law, /§4745\(g\)/);
assert.match(evRule('Virginia', 'hoa', 'common').can, /may restrict or prohibit chargers on the common area/);
assert.match(evRule('Virginia', 'hoa', 'own').can, /cannot prohibit it on property you own/);
assert.match(evRule('Virginia', 'condo', 'assigned').law, /55\.1-1962\.1/);
assert.match(evRule('Florida', 'condo', 'assigned').law, /718\.113\(8\)/);
assert.equal(evRule('Texas', 'hoa', 'assigned').law, '');

// 信：主动答应全部条件；加州写 60 天视为批准；公共区写不跨人行道
const ca = evLetter({ state: 'California', kind: 'condo', where: 'assigned', today: '2026-12-11' });
assert.match(ca, /^To the Board of Directors\n\nI ask for approval to install an electric vehicle charger at my assigned parking space\./);
assert.doesNotMatch(ca, /\[/); // 不填也能发
assert.match(ca, /licensed electrician/);
assert.match(ca, /Please answer in writing by 2027-02-09\.\nUnder California Civil Code §4745\(e\), a request not denied in writing within 60 days is approved\./);
const va = evLetter({ state: 'Virginia', kind: 'hoa', where: 'common', today: '2026-12-11' });
assert.match(va, /No cable crosses the sidewalk/);
assert.doesNotMatch(va, /55\.1-1823\.1 applies/); // 公共区法律偏向协会，不引用
assert.match(evLetter({ state: 'Virginia', kind: 'hoa', where: 'own' }), /Virginia Code §55\.1-1823\.1 applies\./);
assert.match(va, /by 2027-01-10\.\nIf you deny it, please tell me why/);
assert.doesNotMatch(va, /deemed approved/);
assert.match(evLetter({ state: 'Florida', kind: 'condo', where: 'assigned' }), /on a separate meter/);
assert.doesNotMatch(evLetter({ state: 'Texas', kind: 'hoa', where: 'assigned' }), /applies\./);

// 主题
const subject = 'EV charger request — Virginia HOA, common [FG-EV-ab12cd34]';
assert.equal(evReference(subject), 'ab12cd34');
assert.deepEqual(parseEvSubject(subject), { state: 'Virginia', kind: 'hoa', where: 'common' });
assert.equal(parseEvSubject(`Re: ${subject}`), null);
assert.equal(parseEvReply('Approved!'), 'approved');
assert.equal(parseEvReply('Denied, sorry'), 'denied');

// 流程：抄送到达 → 记期限、回业主；业主 DENIED → 下一步建议
const rows = new Map(), out = [];
const db = (strings, ...v) => {
  const q = strings.join('?').replace(/\s+/g, ' ').trim();
  if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
  if (q.startsWith('insert into fretgone.ev_charger_case')) { rows.set(v[0], { reference: v[0], owner_email: v[1], state: v[2], kind: v[3], location: v[4], hoa_name: v[5], sent_on: v[6], due_on: v[7], stage: 'waiting' }); return Promise.resolve([{ reference: v[0] }]); }
  if (q.startsWith('select * from fretgone.ev_charger_case')) return Promise.resolve([rows.get(v[0])].filter(r => r && r.owner_email === v[1] && r.stage !== 'closed'));
  if (q.startsWith('update fretgone.ev_charger_case set stage=\'closed\'')) { const r = rows.get(v.at(-1)); r.stage = 'closed'; return Promise.resolve([]); }
  throw new Error(q);
};
const deps = { db, sendPlain: async (to, m) => out.push({ to, ...m }), replyText: (b) => b, mailbox: 'contact@fretgone.com', today: '2026-12-11' };
await handleEvMail({ ref: 'ab12cd34', subject, body: va.replace('To the Board of Directors', 'To the Board of Directors, Oak Glen HOA'), sender: 'sam@example.com' }, deps);
assert.equal(rows.get('ab12cd34').hoa_name, 'Oak Glen HOA');
assert.equal(rows.get('ab12cd34').due_on, '2027-01-10');
assert.deepEqual(out.map(m => m.to), ['sam@example.com']);
assert.match(out[0].body, /Answer due by 2027-01-10/);
await handleEvMail({ ref: 'ab12cd34', subject: `Re: ${subject}`, body: 'DENIED', sender: 'board@example.com' }, deps); // 只认业主
assert.equal(out.length, 1);
await handleEvMail({ ref: 'ab12cd34', subject: `Re: ${subject}`, body: 'DENIED', sender: 'sam@example.com' }, deps);
assert.match(out.at(-1).subject, /Denied: what next/);
assert.equal(rows.get('ab12cd34').stage, 'closed');

// 到期：加州"视为批准"通知
const due = evDueEmail('cc12cd34', { state: 'California', kind: 'condo', location: 'assigned', sent_on: '2026-12-11' });
assert.match(due.subject, /60 days passed: check, then confirm with your board/);
assert.match(due.body, /Did the board ask you for more information\? A reasonable request pauses the 60 days\./);
assert.match(due.body, /Unless you tell me within 7 days that I am mistaken/);
assert.match(evDueEmail('ee12cd34', { state: 'California', kind: 'condo', location: 'common', sent_on: '2026-12-11' }).subject, /No answer yet/); // 公共区域要许可协议，不按视为批准
assert.match(evDueEmail('dd12cd34', { state: 'Virginia', kind: 'hoa', location: 'common', sent_on: '2026-12-11' }).subject, /No answer yet/);
{
  const sent = [];
  const sql = (strings, ...v) => Promise.resolve(strings.join('?').includes("set stage='due_sent'") ? [{ reference: 'cc12cd34', owner_email: 'o@x', state: 'California', kind: 'condo', location: 'assigned', sent_on: '2026-12-11' }] : []);
  await evClock({ sql, sendPlain: async (to, m) => sent.push({ to, ...m }), today: '2027-02-09' });
  assert.equal(sent[0].to, 'o@x');
}
assert.match(evAck('x', evRule('California', 'condo', 'assigned'), '2027-02-09').body, /may count as approved/);
console.log('ev-charger tests passed');

// 2026-12-11 全流程实测：数据库的 date 是 Date 对象，不能显示成 "Fri Dec 11"
assert.match(evDueEmail('x', { state: 'California', kind: 'condo', location: 'assigned', sent_on: new Date('2026-12-11') }).body, /request on 2026-12-11\./);
console.log('ev-charger date tests passed');
{
  const { evLetter: w, evRule: r } = await import('./ev-charger.mjs');
  assert.match(w({ state: 'New Jersey', kind: 'hoa', where: 'own' }), /§45:22A-48\.4[\s\S]*deemed approved/);
  assert.match(w({ state: 'Maryland', kind: 'condo', where: 'assigned' }), /§11-111\.4/);
  assert.equal(r('New York', 'hoa', 'own').deemed, false);
}

// 协会指定一家贵的公司、另收钱（2026-12-23，1kcxnme）
{
  const { evCostLaw, evJointItems } = await import('./ev-charger.mjs');
  const x = evLetter({ state: 'California', kind: 'condo', where: 'assigned', vendor: 'the one the board signed with in 2014', price: '$6,000 to $10,000, about three times other quotes', fee: '$200 toward a small electrical panel.', today: '2026-12-23' });
  assert.match(x, /I was told I must use one company: the one the board signed with in 2014\. What I know about the price: \$6,000/);
  assert.match(x, /§4745\(b\), a reasonable restriction on a charger is one that does not significantly increase its cost/);
  assert.match(x, /With your answer, please send me:\n1\. The written rule[\s\S]*\n4\. What this payment is for/);
  assert.doesNotMatch(x, /undefined|\.\./);
  assert.match(evLetter({ state: 'Texas', kind: 'hoa', where: 'own', fee: '$50' }), /please send me:\n1\. What this payment is for/);
  assert.equal(evCostLaw('California', 'condo', 'common'), '');
  assert.equal(evCostLaw('Florida', 'hoa', 'assigned'), '');
  assert.match(evCostLaw('Utah', 'condo', 'assigned'), /§57-8-8\.2,/);
  assert.equal(evCostLaw('Colorado', 'condo', 'assigned'), '');
  assert.equal(evJointItems({}).length, 0);
  assert.equal(evJointItems({ vendor: 'X' }).length, 4);
  assert.match(evRule('Oregon', 'condo', 'assigned').law, /100\.627/);
}
