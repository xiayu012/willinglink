// 我们的 AI 打电话（2026-12-10，jimmy："写明白是我们的 AI 会去打电话，尽管提，这是竞争优势"；
// "Twilio 主动拨打电话要收集同意证据，查政策、设计业务流程"）。
//
// 规则依据（查过的，非法律意见）：
// - FCC 24-17（2024-02）：AI 生成的声音按 TCPA 算"人工 / 预录语音"。用这种声音打手机，
//   哪怕是非营销的通知类电话，也要被叫方事先明确同意（prior express consent）；营销要书面同意（我们不打营销电话）。
// - Twilio 不替我们管同意：同意记录、披露、退出都是打电话一方的责任，记录要存在自己库里。
// - 退出（revocation）要能用合理方式随时撤回并照办；FCC 26-67 的新退出规则 2026-11-25 生效。
//
// 所以流程是：
// 1. 不替任何人"代为同意"。董事会把供应商写进方案，不等于供应商同意被我们的 AI 打电话。
//    方案生效后，我们给每个有电话的供应商和董事各发一封邮件，链接到一页同意书（/call-consent/<token>），
//    页面原样显示同意文字、要拨的号码；对方勾选并点按钮才算同意。存：文字原文、号码、时间、IP、浏览器、邮箱。
// 2. 打电话前查库：这个号码在这个方案下有没有未撤回的同意。没有就只发邮件，不打。
// 3. 每通电话开头就说"这是 FretGone 的 AI 助理、自动语音、为某某业主协会的紧急维修打来的"，
//    并告诉对方按 9 可以不再接到这类电话。按 9、邮件回 STOP CALLS、同意页上点停止，都立刻撤回。
// 4. 每通电话记一行（谁、哪个号码、依据哪条同意、结果），和同意记录一起就是证据。

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

/** 美国号码转 E.164；认不出就返回 null（不打）。 */
export function toE164(phone) {
  const d = String(phone || '').replace(/[^\d+]/g, '');
  if (/^\+1\d{10}$/.test(d)) return d;
  const digits = d.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return null;
}

export function consentText({ phone, community, role }) {
  const why = role === 'vendor'
    ? `to dispatch emergency repair jobs for ${community || 'the association'}`
    : `about emergency repairs for ${community || 'the association'}, when an approved vendor has not confirmed or no vendor fits`;
  return `I agree that FretGone's AI assistant may call and text ${phone} at any hour, using an automated, AI-generated voice and automated texts, ${why}. These are not sales calls or texts. I can stop them at any time by pressing 9 during a call, replying STOP to a text, replying STOP CALLS by email, or on this page.`;
}

const token = () => Array.from({ length: 24 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
export const base = () => (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
export const consentUrl = (t) => `${base()}/call-consent/${t}`;

/** 方案生效后：给每个有电话、有邮箱的供应商和董事建一条待同意记录，返回要发的邮件。 */
export async function requestConsents(sql, plan, people) {
  const mails = [];
  for (const p of people) {
    const phone = toE164(p.phone);
    if (!phone || !p.email || !EMAIL_RE.test(p.email)) continue;
    const t = token();
    const text = consentText({ phone, community: plan.community, role: p.role });
    const made = await sql`insert into fretgone.call_consent (token, plan_ref, role, name, email, phone, consent_text)
      values (${t}, ${plan.reference}, ${p.role}, ${p.name}, ${p.email.toLowerCase()}, ${phone}, ${text})
      on conflict (plan_ref, phone, role) do nothing returning token`;
    if (made.length) mails.push({ to: p.email.toLowerCase(), mail: consentRequestEmail(plan, p, t) });
  }
  return mails;
}

export function consentRequestEmail(plan, p, t) {
  const c = plan.community || 'an association';
  return {
    subject: p.role === 'vendor' ? `${c} lists you as an emergency vendor [FG-EP-${plan.reference}]` : `Let our AI call you about emergencies at ${c} [FG-EP-${plan.reference}]`,
    body: [
      p.role === 'vendor'
        ? `The board of ${c} approved you as an emergency vendor. When an owner reports an emergency that fits your trade, we email you the job with the address, the owner's phone and the board's spending limit.`
        : `The emergency repair plan for ${c} is in effect. Owners now reach the approved vendor directly. We bring in a director only when a vendor has not confirmed or no vendor fits.`,
      '',
      p.role === 'vendor'
        ? 'Our AI assistant can also text you the details and call your 24-hour line the moment a job comes in, so nothing waits on email. The call is one short sentence; you press 1 to take the job.'
        : 'Our AI assistant can text you the details and call you when that happens, so you hear about it in a minute instead of finding an email later. You press 1 to take it, or 2 and it calls the next director.',
      '',
      'We only call if you say yes here (it takes one click):',
      consentUrl(t),
      '',
      'If you do not, we keep using email only.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 这个号码在这个方案下有没有有效同意。 */
export async function activeConsent(sql, planRef, phone, role) {
  const e164 = toE164(phone);
  if (!e164) return null;
  const [row] = await sql`select token, name, phone from fretgone.call_consent
    where plan_ref=${planRef} and phone=${e164} and role=${role} and granted_at is not null and revoked_at is null`;
  return row || null;
}

/** 邮件回 STOP CALLS：撤回这个邮箱名下的全部同意。 */
export const isStopCalls = (text) => /^\s*stop\s+calls?\b/i.test(String(text || '').split('\n').find(l => l.trim()) || '');
export async function revokeByEmail(sql, email, how = 'email STOP CALLS') {
  return sql`update fretgone.call_consent set revoked_at=now(), revoked_how=${how} where email=${String(email).toLowerCase()} and revoked_at is null returning token`;
}

/**
 * 打一通紧急电话：先查同意，再记一行，再叫 Twilio 拨。没同意 / 没配置 → 返回 null，调用方照常走邮件。
 * TwiML 由网站的 /api/fretgone/emergency/call 给出，按 call token 找到这一行。
 */
export async function placeEmergencyCall(sql, { planRef, number, role, person, position = 0, text = '' }) {
  if (process.env.FRETGONE_AI_CALLS !== '1') return null;
  const consent = await activeConsent(sql, planRef, person.phone, role);
  if (!consent) return null;
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const user = process.env.TWILIO_API_KEY_SID?.trim() || sid;
  const pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!sid || !user || !pass) return null;
  const auth = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
  // 2026-12-10 jimmy：电话只说一句，要紧的信息在短信和邮件里。所以先发短信（同一条同意），再打电话。
  if (text) await sendText(consent.phone, text, sid, auth).catch(e => console.error('Emergency text failed:', e.message));
  const from = process.env.TWILIO_VOICE_FROM?.trim() || (await serviceNumber(sid, auth));
  if (!from) return null;
  const t = token();
  await sql`insert into fretgone.emergency_call (token, plan_ref, report_number, role, position, name, phone, consent_token, status)
    values (${t}, ${planRef}, ${number}, ${role}, ${position}, ${person.name || null}, ${consent.phone}, ${consent.token}, 'placing')`;
  const url = `${base()}/api/fretgone/emergency/call?c=${t}&s=answer`;
  const params = new URLSearchParams({ To: consent.phone, From: from, Url: url, Timeout: '40', TimeLimit: '300', MachineDetection: 'Enable', StatusCallback: `${base()}/api/fretgone/emergency/call?c=${t}&s=status` });
  params.append('StatusCallbackEvent', 'completed');
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
    method: 'POST',
    headers: { authorization: auth, 'content-type': 'application/x-www-form-urlencoded' },
    body: params,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    await sql`update fretgone.emergency_call set status='failed', result=${String(body?.message || res.status).slice(0, 200)} where token=${t}`;
    return null;
  }
  await sql`update fretgone.emergency_call set status='ringing', call_sid=${body.sid} where token=${t}`;
  return t;
}

/** 用短信服务发一条。回 STOP 由 Twilio 自己处理退订（不进我们的程序）。 */
async function sendText(to, body, sid, auth) {
  const svc = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim();
  if (!svc) return null;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { authorization: auth, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: to, MessagingServiceSid: svc, Body: body.slice(0, 600) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${data?.message ?? ''}`.slice(0, 200));
  return data.sid;
}

/** 短信正文：要紧的信息都在这里（地址、情况、业主电话、上限）。不请对方回短信（我们的号码收短信走别的程序），接单按电话里的 1 或回邮件。 */
export function emergencyText({ role, community, what, where, ownerPhone, cap }) {
  const money = cap ? `$${Number(cap).toLocaleString('en-US')}` : 'the board\'s limit';
  return [
    `FretGone AI assistant: emergency at ${community || 'an association'}${role === 'director' ? ' needs a director' : ''}.`,
    `What: ${String(what || 'not given').slice(0, 160)}`,
    `Where: ${String(where || 'not given').slice(0, 120)}`,
    `Owner phone: ${ownerPhone || 'not given'}`,
    role === 'vendor' ? `Authorized up to ${money}. Take it: press 1 on our call or reply to our email.` : 'Take it: press 1 on our call or reply TAKE to our email.',
    'Reply STOP to stop texts.',
  ].join('\n');
}

/** 没单独配打电话号码时，用短信服务里能打电话的号码（和董事会电话主持人同一个办法）。 */
async function serviceNumber(sid, auth) {
  const svc = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim();
  const url = svc
    ? `https://messaging.twilio.com/v1/Services/${svc}/PhoneNumbers?PageSize=20`
    : `https://api.twilio.com/2010-04-01/Accounts/${sid}/IncomingPhoneNumbers.json?PageSize=20`;
  const res = await fetch(url, { headers: { authorization: auth } }).catch(() => null);
  const body = res ? await res.json().catch(() => ({})) : {};
  const list = body.phone_numbers ?? body.incoming_phone_numbers ?? [];
  const voice = list.find(n => JSON.stringify(n.capabilities ?? '').toLowerCase().includes('voice')) ?? list[0];
  return voice?.phone_number ?? null;
}

/** 电话用的声音：新闻主播那种清楚的（jimmy 2026-12-10："口齿清晰的，不用担心像机器人"）。可用 FRETGONE_CALL_VOICE 换。 */
export const callVoice = () => process.env.FRETGONE_CALL_VOICE?.trim() || 'Google.en-US-Chirp3-HD-Charon';

/**
 * 每通电话说的话：只说一句要点（jimmy："电话只是把事情简短说一下，要紧的信息在短信和邮件里"）。
 * 开头仍然说明是 FretGone 的 AI；按 9 可以停。
 */
export function callScript({ role, community, what, where }) {
  const c = community || 'an association';
  const short = String(what || 'an emergency').replace(/^test only\s*/i, '').split(/[.,;\n]/)[0].slice(0, 60);
  const intro = `Hi, FretGone's A I assistant here, for ${c}. Emergency: ${short}${where ? `, at ${String(where).slice(0, 40)}` : ''}. Details are in your texts.`;
  const ask = role === 'vendor'
    ? 'Press 1 to take it, 2 if you can\'t, 9 to stop calls.'
    : 'Press 1 to handle it, 2 for the next director, 9 to stop calls.';
  return { intro, facts: '', ask };
}
