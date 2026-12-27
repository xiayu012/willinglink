import assert from 'node:assert/strict';
import { ASK, MAX_SENDS, available, isAutomatic, outboxClock, pick } from './outbox.mjs';

assert.equal(pick([{ key: 'web:a', lastSeen: new Date(1) }, { key: 'email:b', lastSeen: new Date(2) }]), 'email:b');
assert.equal(pick([{ key: 'web:a', lastSeen: null }, { key: 'email:b', lastSeen: null }]), 'web:a');
assert.equal(isAutomatic('Mail Delivery Subsystem <mailer-daemon@googlemail.com>', 'x'), true);
assert.equal(isAutomatic('a@agentmail.to', 'Automatic reply: A follow-up'), true);
assert.equal(isAutomatic('a@agentmail.to', 'Out of Office'), true);
assert.equal(isAutomatic('a@agentmail.to', 'Re: A follow-up\n\nYes, got it.'), false);
// 设成 0 关掉：真人邮箱发不出去，测试信箱照发。短信不管怎样都关着。
process.env.FRETGONE_OUTBOX_LIVE = '0';
assert.equal(await available(null, 'email:someone@gmail.com'), false);
assert.equal(await available(null, 'sms:+14155550100'), false);
assert.equal(await available(null, 'email:t@agentmail.to'), true);
// 默认开：只发给有凭证绑定的邮箱。
{
  delete process.env.FRETGONE_OUTBOX_LIVE;
  const asked = [];
  const db = (found) => async (s, ...v) => { asked.push(v); return found ? [{}] : []; };
  assert.equal(await available(db(true), 'email:someone@gmail.com'), true);
  assert.deepEqual(asked[0], ['email:someone@gmail.com', 'email:someone@gmail.com']);
  assert.equal(await available(db(false), 'email:someone@gmail.com'), false);
  assert.equal(await available(db(true), 'sms:+14155550100'), false);
}

/** 内存里的几张表，只认 outbox.mjs 用到的那几句。 */
function world({ rows, bindings = [], heard = [], turns = [], dues = [], starters = {} }) {
  const out = { mail: [], web: [], waits: [], spend: [] };
  const sql = async (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('channel')) return { q, v };
    if (q.startsWith('select * from fretgone.outbox')) return structuredClone(rows.filter((r) => (q.includes("status = 'failed'") ? r.status === 'failed' && r.created_at > v[0] : ['waiting', 'sent'].includes(r.status))));
    if (q.includes("flow = 'outbox_wait'")) return out.waits.filter((w) => w.id === v[0]).slice(-1);
    if (q.includes("values ('outbox_wait'")) { out.waits.push({ id: v[0], detail: v[1] }); return []; }
    if (q.includes('ai_spend')) { out.spend.push(v); return []; }
    if (q.startsWith('select a, b')) return bindings.filter((b) => b.a === v[0] || b.b === v[0]);
    if (q.includes('from fretgone.intake_message where ?')) {
      const f = await v[0], to = f.v[0].replace(/^vid:/, '');
      return heard.filter((h) => h.to === to && h.created_at > v[1]);
    }
    if (q.includes("flow = 'plate'")) return turns.filter((t) => t.key === v[0] && t.created_at > v[1]);
    if (q.includes('emergency_plan')) return [];
    if (q.includes('violation_person')) return starters[v[0]] ? [{ email: starters[v[0]] }] : [];
    if (q.includes('owner_survey_person')) return starters[v[0]] ? [{ email: starters[v[0]] }] : [];
    if (q.startsWith('insert into fretgone.outbox')) { if (!rows.some((r) => r.person_key === v[0] && r.event === v[2])) rows.push({ ...rows[0], id: rows.length + 1, person_key: v[0], body: v[1], event: v[2], status: 'waiting', tried: [], sent_at: [], attempts: 0 }); return []; }
    if (q.includes("flow = 'due_step'")) return dues.filter((d) => d.key === v[0]);
    if (q.startsWith('insert into fretgone.funnel_event')) { out.web.push(v); return []; }
    const row = rows.find((r) => r.id === v.at(q.includes('attempts = attempts + 1') ? -3 : q.includes("'replied'") || q.includes("'failed'") ? -2 : -1));
    if (q.includes("status = 'replied'")) Object.assign(row, { status: 'replied', replied_at: v[0] });
    else if (q.includes("status = 'failed'")) row.status = 'failed';
    else if (q.includes('attempts = attempts + 1')) { row.status = 'sent'; row.attempts++; row.tried.push(v[0]); row.sent_at.push(v[1]); }
    else { row.status = 'waiting'; row.sent_at[row.sent_at.length - 1] = null; }
    return [{ id: row.id }];
  };
  return { sql, out, send: async (to, mail) => out.mail.push({ to, ...mail }), text: async () => assert.fail('texting is closed') };
}

const at = (min) => new Date(Date.parse('2026-12-24T12:00:00Z') + min * 60_000);
const row = (more = {}) => ({ id: 1, person_key: 'web:v1', subject: null, body: 'The 14 days are up.', status: 'waiting', tried: [], sent_at: [], attempts: 0, created_at: at(0), ...more });
const bindings = [{ a: 'email:t@agentmail.to', b: 'web:v1' }];

// 网页聊过、最近用邮件 → 走邮件；没回话就一直是 sent，一天后换网页；两条都没回就 failed。
{
  const rows = [row()];
  const w = world({ rows, bindings, heard: [{ to: 't@agentmail.to', sender: 't@agentmail.to', body: 'hi', created_at: at(-5) }], turns: [{ key: 'web:v1', created_at: at(-600) }] });
  const tick = (min) => outboxClock({ ...w, now: at(min) });
  assert.deepEqual(await tick(1), ['sent']);
  assert.equal(w.out.mail[0].to, 't@agentmail.to');
  assert.match(w.out.mail[0].body, /FretGone AI assistant$/);
  assert.deepEqual(await tick(1.5), [], '一分钟内不重跑');
  assert.deepEqual(await tick(60), ['waiting for a reply']);
  assert.deepEqual(await tick(1500), ['sent']);
  assert.equal(w.out.web.length, 1);
  assert.deepEqual(await tick(1505), ['waiting for a reply']);
  assert.deepEqual(await tick(1520), ['failed']);
  assert.equal(rows[0].attempts, 2);
}
// 自动回复不算；换了渠道回话算。
{
  const rows = [row({ status: 'sent', tried: ['email:t@agentmail.to'], sent_at: [at(3000)], attempts: 1, created_at: at(3000) })];
  const heard = [{ to: 't@agentmail.to', sender: 't@agentmail.to', body: 'Out of office', created_at: at(3001) }];
  const w = world({ rows, bindings, heard, turns: [] });
  assert.deepEqual(await outboxClock({ ...w, now: at(3010) }), ['waiting for a reply']);
  const w2 = world({ rows, bindings, heard, turns: [{ key: 'web:v1', created_at: at(3015) }] });
  assert.deepEqual(await outboxClock({ ...w2, now: at(3020) }), ['replied']);
  assert.equal(rows[0].replied_at.getTime(), at(3015).getTime());
}
// 到了次数上限不再发；发失败退回 waiting，下一轮换一条。
{
  const rows = [row({ attempts: MAX_SENDS, created_at: at(4000) })];
  assert.deepEqual(await outboxClock({ ...world({ rows }), now: at(4001) }), ['failed']);
  const rows2 = [row({ person_key: 'email:t@agentmail.to', created_at: at(5000) })];
  const w = world({ rows: rows2, bindings });
  assert.deepEqual(await outboxClock({ ...w, send: async () => { throw new Error('down'); }, now: at(5001), choose: () => ({ key: 'email:t@agentmail.to' }) }), ['send failed']);
  assert.equal(rows2[0].status, 'waiting');
  assert.deepEqual(await outboxClock({ ...w, now: at(5003) }), ['sent']);
  assert.equal(rows2[0].sent_at[0], null);
  assert.equal(rows2[0].tried.at(-1), 'web:v1');
}
// failed 以后才回话，照样记 replied；没发出去过的不算。
{
  const rows = [row({ status: 'failed', tried: ['web:v1'], sent_at: [at(6000)], attempts: 1, created_at: at(6000) })];
  assert.deepEqual(await outboxClock({ ...world({ rows }), now: at(6100) }), ['no late reply']);
  assert.deepEqual(await outboxClock({ ...world({ rows, turns: [{ key: 'web:v1', created_at: at(6200) }] }), now: at(6201) }), ['replied']);
  assert.equal(rows[0].replied_at.getTime(), at(6200).getTime());
  const unsent = [row({ status: 'failed', tried: ['web:v1'], sent_at: [new Date(NaN)], attempts: 1, created_at: at(7000) })];
  assert.deepEqual(await outboxClock({ ...world({ rows: unsent, turns: [{ key: 'web:v1', created_at: at(7001) }] }), now: at(7002) }), ['no late reply']);
}
// Luna 挑：正常、选了不能用的、坏 JSON、超时、402。
{
  const answers = (content, status = 200) => async (url, init) => {
    asked.push(JSON.parse(init.body));
    return { ok: status === 200, status, json: async () => ({ choices: [{ message: { content } }], usage: { cost: 0.001 } }) };
  };
  const asked = [];
  const heard = [{ to: 't@agentmail.to', sender: 't@agentmail.to', body: 'hi', created_at: at(7900) }];
  const turns = [{ key: 'web:v1', created_at: at(3700) }];
  let clock = 8000;
  const once = async (request, more = {}) => {
    const rows = [row({ created_at: at(clock) })];
    const w = world({ rows, bindings, heard, turns });
    assert.deepEqual(await outboxClock({ ...w, now: at(clock), apiKey: 'k', request, ...more }), ['sent']);
    return { w, rows, key: rows[0].tried[0], wait: w.out.waits[0].detail, clock: (clock += 100) - 100 };
  };
  const good = await once(answers('{"channel":"web","wait_minutes":30}'));
  assert.equal(good.key, 'web:v1');
  assert.equal(good.wait, '30');
  assert.equal(good.w.out.spend.length, 1);
  assert.deepEqual(asked[0].messages, [{ role: 'user', content: `${ASK}\n\nemail: last message 2 hours ago\nweb: last message 3 days ago\nNothing sent yet for this note.\nThe note is one line.` }]);
  assert.equal(asked[0].model, 'openai/gpt-6-luna');
  assert.deepEqual(await outboxClock({ ...good.w, now: at(good.clock + 29), apiKey: 'k', request: answers('x') }), ['waiting for a reply']);
  assert.equal((await once(answers('{"channel":"web","wait_minutes":1}'))).wait, '5');
  assert.equal((await once(answers('{"channel":"web","wait_minutes":99999}'))).wait, '2880');
  assert.equal((await once(answers('{"channel":"web"}'))).wait, '');
  for (const bad of [answers('{"channel":"sms","wait_minutes":30}'), answers('the web one'), answers('', 402)]) {
    const got = await once(bad);
    assert.equal(got.key, 'email:t@agentmail.to');
    assert.equal(got.wait, '');
  }
  const hangs = (url, init) => new Promise((_, fail) => init.signal.addEventListener('abort', () => fail(new Error('timed out'))));
  const keepAlive = setTimeout(() => {}, 2000);
  assert.equal((await once(hangs, { timeout: 20 })).key, 'email:t@agentmail.to');
  clearTimeout(keepAlive);
}
// 事件那一步走邮件：信接在话后面；网页不接。
{
  const letter = 'Dear Board,\n\nPlease stop the parking.\n\nSincerely,\nAna';
  const dues = [{ key: 'email:t@agentmail.to', detail: JSON.stringify({ letter, words: 'The 14 days are up.' }) }];
  const rows = [row({ person_key: 'email:t@agentmail.to', created_at: at(9000) })];
  const w = world({ rows, dues });
  await outboxClock({ ...w, now: at(9001), choose: () => ({ key: 'email:t@agentmail.to' }) });
  assert.equal(w.out.mail[0].body, `The 14 days are up.\n\n----- Your letter -----\n\n${letter}\n\nFretGone AI assistant`);
}
console.log('outbox ok');

// 征集有结果：发起人本人发出过的，话另单向寄到他邮箱一次；网页那条照旧，绑过也不往这个邮箱寄第二遍。
{
  const event = 'survey_done:OS:abcdefgh12', mail = 'email:fg-owner1@example.com';
  for (const [start, bound] of [[100_000, []], [200_000, [{ a: mail, b: 'web:v1' }]]]) {
    const rows = [row({ event, created_at: at(start) })];
    const w = world({ rows, bindings: bound, starters: { abcdefgh12: 'fg-owner1@example.com' } });
    const choose = async (c) => ({ key: c[0].key });
    for (let min = start + 1; min < start + 5000; min += 30) await outboxClock({ ...w, now: at(min), choose });
    assert.deepEqual(w.out.mail.map((m) => m.to), ['fg-owner1@example.com']);
    assert.equal(w.out.web.length, 1);
    assert.equal(rows.length, 2);
  }
  // 照片记录那一步：另寄一条到记录的邮箱，不绑浏览器。
  {
    const rows = [row({ event: 'photos_added:0123456789:7', created_at: at(400_000) })];
    const w = world({ rows, starters: { '0123456789': 'fg-owner1@example.com' } });
    for (let min = 400_001; min < 405_000; min += 30) await outboxClock({ ...w, now: at(min), choose: async (c) => ({ key: c[0].key }) });
    assert.deepEqual(w.out.mail.map((m) => m.to), ['fg-owner1@example.com']);
  }
  // 发起人没本人发出过（查不到）：不另寄。
  const rows = [row({ event, created_at: at(300_000) })];
  const w = world({ rows });
  await outboxClock({ ...w, now: at(300_001), choose: async (c) => ({ key: c[0].key }) });
  assert.equal(rows.length, 1);
  assert.equal(w.out.mail.length, 0);
}

// 标题用这件事自己的，之前有同一标题的邮件就接在那一串里。
{
  const { opening, earlierMail } = await import('./outbox.mjs');
  const { composeFinancialReportMime } = await import('./gmail-send.mjs');
  assert.equal(opening('Dear Board,\n\nThe side gate latch outside my unit is broken, please fix it.'), 'The side gate latch outside my unit is');
  assert.equal(opening('Subject: Gate latch [FG-ES-abc123]\n\nDear Board,'), 'Gate latch');
  const rows = [row({ person_key: 'email:t@agentmail.to', body: 'Your trailer record has a new photo.', created_at: at(9999999) })];
  const w = world({ rows, dues: [{ key: 'email:t@agentmail.to', detail: JSON.stringify({ words: 'Your trailer record has a new photo.', thread: 'Re: Trailer in my space', letter: 'Please move it.' }) }] });
  await outboxClock({ ...w, now: at(10000000) });
  assert.equal(w.out.mail[0].subject, 'Trailer in my space');

  const api = (subject) => async (path) => (path.includes('?q=') ? { messages: [{ id: 'm1' }] } : { threadId: 't1', payload: { headers: [{ name: 'Subject', value: subject }, { name: 'Message-ID', value: '<a@mail.gmail.com>' }] } });
  const prior = await earlierMail(api('Trailer in my space'), 't@agentmail.to', 'Trailer in my space');
  assert.deepEqual(prior, { subject: 'Re: Trailer in my space', reply: { threadId: 't1', messageId: '<a@mail.gmail.com>', references: '' } });
  assert.equal(await earlierMail(api('Please check: Trailer in my space [FG-SL-abc]'), 't@agentmail.to', 'Trailer in my space'), null, '带编号的不接');
  assert.equal(await earlierMail(api('Something else'), 't@agentmail.to', 'Trailer in my space'), null);
  const mime = Buffer.from(composeFinancialReportMime({ mailbox: 'contact@fretgone.com', recipient: 't@agentmail.to', body: 'b', ...prior }), 'base64url').toString();
  assert.match(mime, /In-Reply-To: <a@mail\.gmail\.com>\r\nReferences: <a@mail\.gmail\.com>/);
  console.log('outbox subject and thread ok');
}
