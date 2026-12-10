import assert from 'node:assert/strict';
import { activeConsent, clearAnswer, alertClock, alertPerson, parseTextReply, consentReference, handleConsentReply, parseConsentReply, shortLabel, callVoice, conversationSystem, digitOutcome, emergencyText, nextTurn, openingLine, parseTurn, consentRequestEmail, consentText, isStopCalls, placeEmergencyCall, requestConsents, toE164 } from './ai-call.mjs';

assert.equal(toE164('410-555-0199'), '+14105550199');
assert.equal(toE164('(410) 555-0199'), '+14105550199');
assert.equal(toE164('1 410 555 0199'), '+14105550199');
assert.equal(toE164('+14105550199'), '+14105550199');
assert.equal(toE164('555-0199'), null);

const text = consentText({ phone: '+14105550199', community: 'Maple Court', role: 'vendor' });
assert.match(text, /the Maple Court board's automated assistant \(an AI tool the board uses, provided by FretGone\) may call and text \+14105550199 at any hour, using an AI-generated voice and automated texts, to dispatch emergency repair jobs for Maple Court/);
assert.match(text, /not sales calls or texts/);
assert.match(text, /pressing 9 during a call, replying STOP to a text, or replying STOP to this email/);

assert.equal(isStopCalls('STOP CALLS'), true);
assert.equal(isStopCalls('stop call please'), true);
assert.equal(isStopCalls('Please stop the leak'), false);

// 电话：以 HOA 董事会的自动助理说话，不报 FretGone；开场一句话 + 一个问题
const open = openingLine({ role: 'vendor', community: 'Maple Court', what: 'TEST ONLY water through ceiling, dripping fast', where: 'Unit 3B' });
assert.equal(open, 'Maple Court HOA here. Water leak, Unit 3B. Can you take it?');
assert.ok(open.split(' ').length <= 12); // 像闹钟：一句话
assert.equal(openingLine({ role: 'vendor', community: 'Oak Condo', what: 'front door lock broken', where: 'Building A, lobby' }), 'Oak Condo here. Broken lock, Building A. Can you take it?');
assert.equal(shortLabel('something odd'), 'Emergency repair');
assert.doesNotMatch(open, /FretGone/);
assert.equal(openingLine({ role: 'director', name: 'Pat Kim', community: 'X', what: 'no heat' }), 'X HOA here, Pat. No heat, no vendor yet. Can you handle it?');
const sys = conversationSystem({ role: 'vendor', community: 'Maple Court', what: 'water through ceiling', where: 'Unit 3B', ownerPhone: '410-555-0123', cap: 1000 });
assert.match(sys, /board's automated assistant/);
assert.match(sys, /do not mention any company or product name/);
assert.match(sys, /4 1 0 5 5 5 0 1 2 3/);
assert.match(sys, /up to 1000 dollars/);
assert.doesNotMatch(sys, /FretGone/);
assert.equal(callVoice(), 'Google.en-US-Chirp3-HD-Charon');
assert.deepEqual(parseTurn('{"say":"Sure, it is unit 3B.","outcome":"continue"}'), { say: 'Sure, it is unit 3B.', outcome: 'continue' });
assert.deepEqual(parseTurn('Here: {"say":"Great, thanks!","outcome":"accept"}'), { say: 'Great, thanks!', outcome: 'accept' });
assert.equal(parseTurn('not json').outcome, 'continue');
assert.equal(parseTurn('{"say":"x","outcome":"maybe"}').outcome, 'continue');
assert.equal(digitOutcome('1'), 'accept');
assert.equal(digitOutcome('9'), 'stop');
assert.equal(clearAnswer('Yes.'), 'accept');
assert.equal(clearAnswer("No, I can't tonight"), 'decline');
assert.equal(clearAnswer('please stop calling me'), 'stop');
assert.equal(clearAnswer('where exactly is the leak in the building'), null);
// 一轮：按键、明确的一句话不问模型；其它交给模型，带上历史
let seen = null;
const gen = async (x) => { seen = x; return '{"say":"It is in unit 3B. Can you take it?","outcome":"continue"}'; };
assert.equal((await nextTurn({ facts: {}, history: [], heard: '', digits: '1', generate: gen })).outcome, 'accept');
assert.equal((await nextTurn({ facts: {}, history: [], heard: 'Yes.', digits: '', generate: gen })).outcome, 'accept');
assert.equal(seen, null);
const turn = await nextTurn({ facts: { role: 'vendor', community: 'Maple Court' }, history: [{ who: 'assistant', text: open }], heard: 'where exactly?', digits: '', generate: gen });
assert.deepEqual(turn, { say: 'It is in unit 3B. Can you take it?', outcome: 'continue' });
assert.deepEqual(seen.messages, [{ role: 'assistant', content: open }, { role: 'user', content: 'where exactly?' }]);
// 短信：多换行；写明两分钟没回就打电话；不报 FretGone
const sms = emergencyText({ role: 'vendor', community: 'Maple Court', what: 'water through ceiling', where: 'Unit 3B', ownerPhone: '410-555-0123', cap: 1000 });
assert.equal(sms, [
  'Maple Court HOA: emergency job.',
  'Water leak, Unit 3B.',
  'Owner: 410-555-0123.',
  'Approved up to $1,000.',
  '',
  'Reply YES to take it, or NO.',
  "No reply in 2 minutes? We'll call you.",
  'Details are in your email.',
].join('\n'));
// 换行被手机吞掉时也要读得通：每行都以标点结尾
assert.ok(sms.split('\n').filter(Boolean).every(l => /[.?]$/.test(l)));
assert.doesNotMatch(sms, /FretGone/);
assert.equal(parseTextReply('Yes'), 'yes');
assert.equal(parseTextReply('on my way'), 'yes');
assert.equal(parseTextReply('no, booked tonight'), 'no');
assert.equal(parseTextReply('what address?'), null);

// 同意：回邮件 YES（2026-12-10 jimmy：不用网页链接）
const tok = 'a'.repeat(24);
const mail = consentRequestEmail({ reference: 'ab12cd34', community: 'Maple Court' }, { role: 'vendor', consentText: text }, tok);
assert.match(mail.subject, /^Maple Court emergency jobs: reply YES to get calls and texts \[FG-CC-a{24}\]$/);
assert.equal(consentReference(mail.subject), tok);
assert.match(mail.body, /To agree, reply YES to this email\. This is what you agree to:/);
assert.ok(mail.body.includes(text));
assert.doesNotMatch(mail.body, /https?:\/\//);
assert.equal(parseConsentReply('Yes\n\nOn Tue... wrote:'), 'yes');
assert.equal(parseConsentReply('STOP'), 'stop');
assert.equal(parseConsentReply('who is this?'), null);
{
  const rows2 = [{ token: tok, email: 'dispatch@harbor.test', phone: '+14105550199', plan_ref: 'ab12cd34' }];
  const updates = [], out = [];
  const db2 = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('select token, email, phone, plan_ref')) return Promise.resolve(rows2.filter(r => r.token === v[0]));
    if (q.startsWith('update fretgone.call_consent')) { updates.push({ q, v }); return Promise.resolve([]); }
    throw new Error(q);
  };
  const deps2 = { db: db2, replyText: (b) => b, sendPlain: async (to, m) => out.push({ to, ...m }) };
  await handleConsentReply({ token: tok, body: 'YES', sender: 'someone@else.test', messageId: '<x>' }, deps2);
  assert.equal(updates.length, 0); // 别人回的不算
  await handleConsentReply({ token: tok, body: 'yes', sender: 'Dispatch@Harbor.test', messageId: '<m1@mail>' }, deps2);
  assert.match(updates[0].q, /granted_at=.*method='email reply', evidence_message_id=/);
  assert.ok(updates[0].v.includes('<m1@mail>'));
  assert.match(out[0].subject, /Calls and texts are on/);
}

// 假库：同意请求只给有电话 + 邮箱的人；没同意不打；同意了才打。
const rows = [], calls = [];
const sql = (strings, ...v) => {
  const q = strings.join('?').replace(/\s+/g, ' ').trim();
  if (q.startsWith('insert into fretgone.call_consent')) {
    if (rows.some(r => r.plan_ref === v[1] && r.phone === v[5] && r.role === v[2])) return Promise.resolve([]);
    rows.push({ token: v[0], plan_ref: v[1], role: v[2], name: v[3], email: v[4], phone: v[5], granted_at: null, revoked_at: null });
    return Promise.resolve([{ token: v[0] }]);
  }
  if (q.startsWith('select token, name, phone from fretgone.call_consent')) {
    return Promise.resolve(rows.filter(r => r.plan_ref === v[0] && r.phone === v[1] && r.role === v[2] && r.granted_at && !r.revoked_at));
  }
  if (q.startsWith('insert into fretgone.emergency_call')) { calls.push({ token: v[0], phone: v[6], status: 'placing' }); return Promise.resolve([]); }
  if (q.startsWith("update fretgone.emergency_call set status='ringing'")) { calls.find(c => c.token === v[1]).status = 'ringing'; return Promise.resolve([]); }
  if (q.startsWith("update fretgone.emergency_call set status='failed'")) { calls.find(c => c.token === v[1]).status = 'failed'; return Promise.resolve([]); }
  throw new Error(`unexpected query: ${q}`);
};
const mails = await requestConsents(sql, { reference: 'ab12cd34', community: 'Maple Court' }, [
  { role: 'vendor', name: 'Harbor', email: 'Dispatch@harbor.test', phone: '410-555-0199' },
  { role: 'vendor', name: 'KeyFast', email: '', phone: '410-555-0188' }, // 没邮箱：没法收同意，不打
  { role: 'director', name: 'Ana', email: 'ana@example.com', phone: '' }, // 没电话
  { role: 'director', name: 'Pat', email: 'pat@example.com', phone: '410-555-0100' },
]);
assert.deepEqual(mails.map(m => m.to), ['dispatch@harbor.test', 'pat@example.com']);
assert.equal((await requestConsents(sql, { reference: 'ab12cd34' }, [{ role: 'vendor', name: 'Harbor', email: 'dispatch@harbor.test', phone: '410-555-0199' }])).length, 0); // 不重复请求

const vendor = { name: 'Harbor', phone: '410-555-0199' };
process.env.FRETGONE_AI_CALLS = '1';
Object.assign(process.env, { TWILIO_ACCOUNT_SID: 'ACtest', TWILIO_AUTH_TOKEN: 'secret', TWILIO_VOICE_FROM: '+12025550100' });
const realFetch = globalThis.fetch;
const placed = [];
globalThis.fetch = async (url, init) => { placed.push({ url, body: String(init.body) }); return { ok: true, json: async () => ({ sid: 'CA123' }) }; };
assert.equal(await placeEmergencyCall(sql, { planRef: 'ab12cd34', number: 1, role: 'vendor', person: vendor }), null); // 还没同意
assert.equal(placed.length, 0);
rows[0].granted_at = new Date();
assert.ok(await activeConsent(sql, 'ab12cd34', '(410) 555-0199', 'vendor'));
process.env.TWILIO_MESSAGING_SERVICE_SID = 'MGtest';
const t = await placeEmergencyCall(sql, { planRef: 'ab12cd34', number: 1, role: 'vendor', person: vendor, text: sms });
assert.ok(t);
assert.equal(placed.length, 3); // 先两条短信（事实一条、回复方式一条），再电话
assert.match(placed[0].url, /Accounts\/ACtest\/Messages\.json$/);
assert.match(placed[0].body, /MessagingServiceSid=MGtest/);
assert.match(placed[0].body, /Owner%3A\+410-555-0123/);
assert.match(placed[1].url, /Messages\.json$/);
assert.match(placed[1].body, /Reply\+YES/);
assert.match(placed[2].url, /Accounts\/ACtest\/Calls\.json$/);
assert.match(placed[2].body, /To=%2B14105550199/);
assert.match(placed[2].body, /emergency%2Fcall%3Fc%3D/);
assert.equal(calls[0].status, 'ringing');
rows[0].revoked_at = new Date();
assert.equal(await placeEmergencyCall(sql, { planRef: 'ab12cd34', number: 2, role: 'vendor', person: vendor }), null); // 撤回后不打
process.env.FRETGONE_AI_CALLS = '0';
rows[0].revoked_at = null;
assert.equal(await placeEmergencyCall(sql, { planRef: 'ab12cd34', number: 3, role: 'vendor', person: vendor }), null); // 总开关关着不打
// 先发短信、记待打；两分钟后时钟才打电话
{
  process.env.FRETGONE_AI_CALLS = '1';
  rows[0].revoked_at = null; rows[0].granted_at = new Date();
  placed.length = 0;
  const alerts = [];
  const sql2 = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('insert into fretgone.emergency_alert')) { alerts.push({ token: v[0], plan_ref: v[1], report_number: v[2], role: v[3], position: v[4], name: v[5], phone: v[6], texted: Date.now(), called: null }); return Promise.resolve([]); }
    if (q.startsWith('update fretgone.emergency_alert a set called_at=now()')) {
      const due = alerts.filter(a => !a.called && a.texted < Date.now() - 120_000);
      for (const a of due) a.called = Date.now();
      return Promise.resolve(due);
    }
    if (q.startsWith("update fretgone.emergency_alert a set result='resolved before call'")) return Promise.resolve([]);
    return sql(strings, ...v);
  };
  const t1 = await alertPerson(sql2, { planRef: 'ab12cd34', number: 5, role: 'vendor', person: vendor, text: sms });
  assert.ok(t1);
  assert.equal(placed.length, 2); // 只发了短信（两条）
  assert.ok(placed.every(p => /Messages\.json$/.test(p.url)));
  await alertClock({ sql: sql2 });
  assert.equal(placed.length, 2); // 还没到两分钟，不打
  alerts[0].texted -= 121_000;
  await alertClock({ sql: sql2 });
  assert.equal(placed.length, 3);
  assert.match(placed[2].url, /Calls\.json$/);
  await alertClock({ sql: sql2 });
  assert.equal(placed.length, 3); // 只打一次
  process.env.FRETGONE_AI_CALLS = '0';
}
globalThis.fetch = realFetch;

console.log('ai-call tests passed');
