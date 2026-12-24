import assert from 'node:assert/strict';
import { MAX_SENDS, available, isAutomatic, outboxClock, pick } from './outbox.mjs';

assert.equal(pick([{ key: 'web:a', lastSeen: new Date(1) }, { key: 'email:b', lastSeen: new Date(2) }]), 'email:b');
assert.equal(pick([{ key: 'web:a', lastSeen: null }, { key: 'email:b', lastSeen: null }]), 'web:a');
assert.equal(isAutomatic('Mail Delivery Subsystem <mailer-daemon@googlemail.com>', 'x'), true);
assert.equal(isAutomatic('a@agentmail.to', 'Automatic reply: A follow-up'), true);
assert.equal(isAutomatic('a@agentmail.to', 'Out of Office'), true);
assert.equal(isAutomatic('a@agentmail.to', 'Re: A follow-up\n\nYes, got it.'), false);
// 真人邮箱和短信在第一版里都发不出去。
assert.equal(await available(null, 'email:someone@gmail.com'), false);
assert.equal(await available(null, 'sms:+14155550100'), false);
assert.equal(await available(null, 'email:t@agentmail.to'), true);

/** 内存里的几张表，只认 outbox.mjs 用到的那几句。 */
function world({ rows, bindings = [], heard = [], turns = [] }) {
  const out = { mail: [], web: [] };
  const sql = async (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('channel')) return { q, v };
    if (q.startsWith('select * from fretgone.outbox')) return structuredClone(rows.filter((r) => (q.includes("status = 'failed'") ? r.status === 'failed' && r.created_at > v[0] : ['waiting', 'sent'].includes(r.status))));
    if (q.startsWith('select a, b')) return bindings.filter((b) => b.a === v[0] || b.b === v[0]);
    if (q.includes('from fretgone.intake_message where ?')) {
      const f = await v[0], to = f.v[0].replace(/^vid:/, '');
      return heard.filter((h) => h.to === to && h.created_at > v[1]);
    }
    if (q.includes("flow = 'plate'")) return turns.filter((t) => t.key === v[0] && t.created_at > v[1]);
    if (q.includes('emergency_plan')) return [];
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
  assert.deepEqual(await outboxClock({ ...w, send: async () => { throw new Error('down'); }, now: at(5001), choose: () => 'email:t@agentmail.to' }), ['send failed']);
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
console.log('outbox ok');
