import assert from 'node:assert/strict';
import { activeConsent, callScript, callVoice, emergencyText, consentRequestEmail, consentText, isStopCalls, placeEmergencyCall, requestConsents, toE164 } from './ai-call.mjs';

assert.equal(toE164('410-555-0199'), '+14105550199');
assert.equal(toE164('(410) 555-0199'), '+14105550199');
assert.equal(toE164('1 410 555 0199'), '+14105550199');
assert.equal(toE164('+14105550199'), '+14105550199');
assert.equal(toE164('555-0199'), null);

const text = consentText({ phone: '+14105550199', community: 'Maple Court', role: 'vendor' });
assert.match(text, /FretGone's AI assistant may call and text \+14105550199 at any hour, using an automated, AI-generated voice and automated texts, to dispatch emergency repair jobs for Maple Court/);
assert.match(text, /not sales calls or texts/);
assert.match(text, /pressing 9 during a call, replying STOP to a text, replying STOP CALLS by email, or on this page/);

assert.equal(isStopCalls('STOP CALLS'), true);
assert.equal(isStopCalls('stop call please'), true);
assert.equal(isStopCalls('Please stop the leak'), false);

// 电话只说一句要点；要紧的信息在短信里
const s = callScript({ role: 'vendor', community: 'Maple Court', what: 'TEST ONLY water through ceiling, dripping fast', where: 'Unit 3B' });
assert.equal(s.intro, "Hi, FretGone's A I assistant here, for Maple Court. Emergency: water through ceiling, at Unit 3B. Details are in your texts.");
assert.equal(s.ask, "Press 1 to take it, 2 if you can't, 9 to stop calls.");
assert.ok(`${s.intro} ${s.ask}`.length < 180);
assert.match(callScript({ role: 'director', community: 'X' }).ask, /2 for the next director/);
assert.equal(callVoice(), 'Google.en-US-Chirp3-HD-Charon');
const sms = emergencyText({ role: 'vendor', community: 'Maple Court', what: 'water through ceiling', where: 'Unit 3B', ownerPhone: '410-555-0123', cap: 1000 });
assert.match(sms, /^FretGone AI assistant: emergency at Maple Court\./);
assert.match(sms, /Where: Unit 3B\nOwner phone: 410-555-0123\nAuthorized up to \$1,000\. Take it: press 1 on our call or reply to our email\./);
assert.match(sms, /Reply STOP to stop texts\.$/);

const mail = consentRequestEmail({ reference: 'ab12cd34', community: 'Maple Court' }, { role: 'vendor' }, 'tok123');
assert.match(mail.subject, /Maple Court lists you as an emergency vendor \[FG-EP-ab12cd34\]/);
assert.match(mail.body, /https:\/\/fretgone\.com\/call-consent\/tok123/);
assert.match(mail.body, /only call if you say yes/);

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
assert.equal(placed.length, 2); // 先短信，再电话
assert.match(placed[0].url, /Accounts\/ACtest\/Messages\.json$/);
assert.match(placed[0].body, /MessagingServiceSid=MGtest/);
assert.match(placed[0].body, /Owner\+phone%3A\+410-555-0123/);
assert.match(placed[1].url, /Accounts\/ACtest\/Calls\.json$/);
assert.match(placed[1].body, /To=%2B14105550199/);
assert.match(placed[1].body, /emergency%2Fcall%3Fc%3D/);
assert.equal(calls[0].status, 'ringing');
rows[0].revoked_at = new Date();
assert.equal(await placeEmergencyCall(sql, { planRef: 'ab12cd34', number: 2, role: 'vendor', person: vendor }), null); // 撤回后不打
process.env.FRETGONE_AI_CALLS = '0';
rows[0].revoked_at = null;
assert.equal(await placeEmergencyCall(sql, { planRef: 'ab12cd34', number: 3, role: 'vendor', person: vendor }), null); // 总开关关着不打
globalThis.fetch = realFetch;

console.log('ai-call tests passed');
