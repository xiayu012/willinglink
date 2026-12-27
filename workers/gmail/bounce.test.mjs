import assert from 'node:assert/strict';
import { handleBounce } from './bounce.mjs';

const b64 = (t) => Buffer.from(t).toString('base64url');
function fake({ recipients = ['board@hoa.example'], owner = 'me@home.example' } = {}) {
  const state = { stage: 'waiting', events: [], sent: [] };
  const db = async (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes("flow = 'hand_letter_case'")) return owner ? [{ detail: owner }] : [];
    if (q.includes('from fretgone.escalation_case')) return [{ recipients, subject: 'Fence [FG-ES-abc123]', letter: 'Please fix the fence.' }];
    if (q.includes("flow='hand_letter_bounce'") && q.startsWith('select')) return state.events.map((detail) => ({ detail }));
    if (q.startsWith('insert into fretgone.funnel_event')) { state.events.push(v[1]); return []; }
    if (q.includes('update fretgone.escalation_case')) { state.stage = 'closed'; return []; }
    throw new Error(q);
  };
  return { state, db, send: async (to, mail) => { state.sent.push({ to, ...mail }); } };
}
const bounce = (failed, action = 'failed', quoted = '<sent@mail.gmail.com>', title = 'Delivery Status Notification (Failure)') => ({ id: 'm1', payload: {
  mimeType: 'multipart/report',
  headers: [{ name: 'Subject', value: title }, { name: 'X-Failed-Recipients', value: failed }, { name: 'In-Reply-To', value: quoted }],
  parts: [
    { mimeType: 'text/plain', body: { data: b64(`Your message wasn't delivered to ${failed}.`) } },
    { mimeType: 'message/delivery-status', body: { data: b64(`Final-Recipient: rfc822; ${failed}\nAction: ${action}\nStatus: 5.1.1\n`) } },
    { mimeType: 'message/rfc822', parts: [{ mimeType: 'text/plain', headers: [{ name: 'Subject', value: 'Fence [FG-ES-abc123]' }, { name: 'To', value: 'board@hoa.example, other@hoa.example' }], body: { data: b64('Please fix') } }] },
  ],
} });
// 已发邮件：只有 <sent@mail.gmail.com> 是我们寄出的那封。
const api = async (path) => {
  if (path.startsWith('/messages?q=')) return decodeURIComponent(path).includes('rfc822msgid:sent@mail.gmail.com') ? { messages: [{ id: 's1' }] } : {};
  return { labelIds: ['SENT'], payload: { headers: [{ name: 'Subject', value: 'Fence [FG-ES-abc123]' }, { name: 'To', value: 'board@hoa.example, other@hoa.example' }] } };
};
const run = (x, message, sender = 'mailer-daemon@googlemail.com') => handleBounce({ db: x.db, send: x.send, message, sender, api });

let x = fake();
assert.equal(await run(x, bounce('Board@hoa.example')), true);
assert.equal(x.state.stage, 'closed');
assert.equal(x.state.sent[0].to, 'me@home.example');
assert.equal(x.state.sent[0].subject, 'Not delivered: Fence');
assert.match(x.state.sent[0].body, /did not reach board@hoa\.example/);
assert.match(x.state.sent[0].body, /stopped counting/);
assert.equal(await run(x, bounce('board@hoa.example')), true);
assert.equal(x.state.sent.length, 1, '同一退信只说一次');

x = fake({ recipients: ['board@hoa.example', 'other@hoa.example'] });
assert.equal(await run(x, bounce('board@hoa.example')), true);
assert.equal(x.state.stage, 'waiting', '还有地址没退，照常计时');
assert.match(x.state.sent[0].body, /No bounce came back for other@hoa\.example/);
assert.equal(await run(x, bounce('other@hoa.example')), true);
assert.equal(x.state.stage, 'closed', '全退了才停');

// 第三项：这封归不归退信处理（归了也什么都不动）。
for (const [name, mail, claimed, sender, opts] of [
  ['延迟不算', bounce('board@hoa.example', 'delayed'), true, undefined, {}],
  ['只有案号，没引用我们寄出的 Message-ID', bounce('board@hoa.example', 'failed', '<forged@evil.example>'), true, undefined, {}],
  ['失败地址不是那封寄过的', bounce('stranger@evil.example'), true, undefined, {}],
  ['失败的是抄送的寄信人自己', bounce('me@home.example'), true, undefined, {}],
  ['普通发件人不算', bounce('board@hoa.example'), false, 'board@hoa.example', {}],
  ['不是代寄的个案', bounce('board@hoa.example'), false, undefined, { owner: '' }],
]) {
  x = fake(opts);
  assert.equal(await run(x, mail, sender), claimed, name);
  assert.equal(x.state.sent.length, 0, name);
  assert.equal(x.state.stage, 'waiting', name);
}

// 没有投递状态那一段时靠 X-Failed-Recipients。
x = fake();
const plain = bounce('board@hoa.example');
plain.payload.parts.splice(1, 1);
assert.equal(await run(x, plain), true);
assert.equal(x.state.stage, 'closed');
console.log('bounce tests ok');
