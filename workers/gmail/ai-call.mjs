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
  return `I agree that the ${community || 'association'} board's automated assistant (an AI tool the board uses, provided by FretGone) may call and text ${phone} at any hour, using an AI-generated voice and automated texts, ${why}. These are not sales calls or texts. I can stop them at any time by pressing 9 during a call, replying STOP to a text, or replying STOP to this email.`;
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
    if (made.length) mails.push({ to: p.email.toLowerCase(), mail: consentRequestEmail(plan, { ...p, consentText: text }, t) });
  }
  return mails;
}

// 2026-12-10 jimmy："不要用网页链接点同意，拿电子邮件的回复当作同意证据。"
// 所以同意请求是一封邮件，原样写出同意的文字和号码；对方回 YES 就算同意。
// 证据 = 那封回信本身：发件地址（要和我们发去的地址一致）、Message-ID、收到时间、回信原文。
const CONSENT_TAG = /\[FG-CC-([a-z0-9]{24})\]/i;
export const consentReference = (subject) => String(subject || '').match(CONSENT_TAG)?.[1]?.toLowerCase() || null;

export function consentRequestEmail(plan, p, t) {
  const c = plan.community || 'an association';
  return {
    subject: p.role === 'vendor' ? `${c} emergency jobs: reply YES to get calls and texts [FG-CC-${t}]` : `${c} emergencies: reply YES to get calls and texts [FG-CC-${t}]`,
    body: [
      p.role === 'vendor'
        ? `${c} approved you as an emergency vendor. Jobs come by email.`
        : `${c}'s emergency plan is in effect. You're needed only when no vendor takes a job.`,
      '',
      p.role === 'vendor' ? 'Want a text and a call the minute a job comes in? Reply YES.' : 'Want a text and a call when that happens? Reply YES.',
      '',
      'By replying YES you agree to:',
      '',
      `"${p.consentText}"`,
      '',
      'No reply means email only. Reply STOP any time.',
      '',
      `${c} board`,
    ].join('\n'),
    // 对供应商这类 HOA 以外的人，以董事会的名义发，不报 FretGone（同意条款里如实写明工具由谁提供）。
    ...(p.role === 'vendor' ? { senderName: `${c} board` } : {}),
  };
}

/** 回信第一行：YES / STOP。 */
export function parseConsentReply(text) {
  const first = String(text || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  if (/^(stop|no|unsubscribe|cancel)\b/i.test(first)) return 'stop';
  if (/^(yes|y|i agree|agree|ok|okay|sure|yes please)\b/i.test(first)) return 'yes';
  return null;
}

/** 收信程序：[FG-CC-…] 的回信。只认我们发去的那个邮箱回的信。 */
export async function handleConsentReply({ token, body, sender, messageId, receivedAt }, { db, sendPlain, replyText }) {
  const [row] = await db`select token, email, phone, plan_ref from fretgone.call_consent where token=${token}`;
  if (!row || String(sender || '').toLowerCase() !== row.email) return;
  const text = replyText(body);
  const r = parseConsentReply(text);
  if (r === 'yes') {
    await db`update fretgone.call_consent set granted_at=${receivedAt || new Date()}, method='email reply', evidence_message_id=${messageId || null},
      evidence_from=${row.email}, evidence_text=${String(text).slice(0, 2000)}, revoked_at=null, revoked_how=null where token=${token}`;
    await sendPlain(row.email, { subject: `Calls and texts are on [FG-CC-${token}]`, body: `Thank you. Emergency calls and texts are on for ${row.phone}. Reply STOP any time to end them.\n\nFretGone` }).catch(() => {});
  } else if (r === 'stop') {
    await db`update fretgone.call_consent set revoked_at=now(), revoked_how='email STOP' where token=${token} and revoked_at is null`;
    await sendPlain(row.email, { subject: `Calls and texts are off [FG-CC-${token}]`, body: 'Done. No more calls or texts. You will still get emails.\n\nFretGone' }).catch(() => {});
  }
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
  if (text) await sendTexts(consent.phone, text, sid, auth).catch(e => console.error('Emergency text failed:', e.message));
  const from = process.env.TWILIO_VOICE_FROM?.trim() || (await serviceNumber(sid, auth));
  if (!from) return null;
  const t = token();
  await sql`insert into fretgone.emergency_call (token, plan_ref, report_number, role, position, name, phone, consent_token, status)
    values (${t}, ${planRef}, ${number}, ${role}, ${position}, ${person.name || null}, ${consent.phone}, ${consent.token}, 'placing')`;
  const url = `${base()}/api/fretgone/emergency/call?c=${t}&s=answer`;
  const params = new URLSearchParams({ To: consent.phone, From: from, Url: url, Timeout: '40', TimeLimit: '300', StatusCallback: `${base()}/api/fretgone/emergency/call?c=${t}&s=status` });
  // 2026-12-10 jimmy：接通后等了 8 秒才有声音。那是答录机检测在等；不开它，接通就说话（语音信箱也只会听到开头那句）。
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

/**
 * 短信正文（jimmy 2026-12-10："先发短信，两分钟没回复再打电话，短信里也说清楚；排版多换行"）。
 * 要紧信息都在这里；回 YES / NO 就是答复（我们的号码收到的回复由网站先认领，见 lib/fretgone/emergency/sms.ts）。
 */
export function emergencyText({ role, community, what, where, ownerPhone, cap }) {
  // jimmy 2026-12-10 截图：手机上收到的短信换行全被吞掉、挤成一段（换行在我们这边是对的，
  // 是送达或收信 App 把它压成了一行）。所以不靠换行排版：
  // 1) 分成两条短信（两个气泡），事实一条、要对方做什么一条——气泡之间的分隔谁也压不掉；
  // 2) 每行都是以句号结尾的短句，就算换行被吞，读起来也是一句一句的。
  // 两个气泡之间用空行隔开，sendTexts 按空行拆开逐条发。
  const c = String(community || 'Your HOA').trim();
  const who = /\b(hoa|condo|condominium|association|owners)$/i.test(c) ? c : `${c} HOA`;
  const place = String(where || 'location not given').split(/[,;]/)[0].trim().slice(0, 40).replace(/[.]+$/, '');
  const facts = [
    role === 'director' ? `${who}: emergency, no vendor yet.` : `${who}: emergency job.`,
    `${shortLabel(what)}, ${place}.`,
    `Owner: ${ownerPhone || 'not given'}.`,
    ...(role === 'vendor' ? [cap ? `Approved up to $${Number(cap).toLocaleString('en-US')}.` : "Approved up to the board's limit."] : []),
  ];
  const action = [
    role === 'vendor' ? 'Reply YES to take it, or NO.' : 'Reply YES to handle it, or NO.',
    "No reply in 2 minutes? We'll call you.",
    'Details are in your email.',
  ];
  return [facts.join('\n'), action.join('\n')].join('\n\n');
}

/** 按空行拆成几条短信，依次发出（一条发完再发下一条，保证顺序）。 */
async function sendTexts(to, text, sid, auth) {
  for (const part of String(text).split(/\n\s*\n/).map(x => x.trim()).filter(Boolean)) await sendText(to, part, sid, auth);
}

/**
 * 先发短信、记一条待打电话（emergency_alert）；两分钟没回，收信程序的时钟再打电话（alertClock）。
 * 没同意、没配置 → 返回 null，调用方照常只发邮件。
 */
export async function alertPerson(sql, { planRef, number, role, person, position = 0, text }) {
  if (process.env.FRETGONE_AI_CALLS !== '1') return null;
  const consent = await activeConsent(sql, planRef, person.phone, role);
  if (!consent) return null;
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const user = process.env.TWILIO_API_KEY_SID?.trim() || sid;
  const pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!sid || !user || !pass) return null;
  const auth = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
  const t = token();
  await sql`insert into fretgone.emergency_alert (token, plan_ref, report_number, role, position, name, phone, consent_token)
    values (${t}, ${planRef}, ${number}, ${role}, ${position}, ${person.name || null}, ${consent.phone}, ${consent.token})`;
  await sendTexts(consent.phone, text, sid, auth).catch(e => console.error('Emergency text failed:', e.message));
  return t;
}

/** 两分钟没回短信：打电话。每条提醒只打一次；事情已经有人接了就不打。 */
export async function alertClock({ sql }) {
  const due = await sql`update fretgone.emergency_alert a set called_at=now()
    from fretgone.emergency_report r
    where r.reference=a.plan_ref and r.number=a.report_number and a.called_at is null and a.result is null
      and a.texted_at < now() - interval '2 minutes' and r.status in ('open', 'dispatched')
    returning a.plan_ref, a.report_number, a.role, a.position, a.name, a.phone`;
  for (const a of due) {
    await placeEmergencyCall(sql, { planRef: a.plan_ref, number: a.report_number, role: a.role, person: { name: a.name, phone: a.phone }, position: a.position })
      .catch(e => console.error('Emergency call after text failed:', e.message));
  }
  // 事情已经有人接了的：不再打。
  await sql`update fretgone.emergency_alert a set result='resolved before call' from fretgone.emergency_report r
    where r.reference=a.plan_ref and r.number=a.report_number and a.called_at is null and a.result is null and r.status not in ('open', 'dispatched')`;
}

/** 回短信：YES / NO（STOP 由 Twilio 自己处理，到不了这里）。 */
export function parseTextReply(text) {
  const t = String(text || '').trim().toLowerCase();
  if (/^(yes|y|yep|yeah|ok|okay|on it|on my way|omw|i'?ll take it|take it|confirmed?)\b/.test(t)) return 'yes';
  if (/^(no|n|nope|can'?t|cannot|not available|busy|pass)\b/.test(t)) return 'no';
  return null;
}

/** 通用拨号：给一个号码打电话，TwiML 从 url 取，结束回调到 statusCallback。返回 call sid；没配置返回 null。 */
export async function startCall({ to, url, statusCallback, machineDetection = false }) {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const user = process.env.TWILIO_API_KEY_SID?.trim() || sid;
  const pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!sid || !user || !pass) return null;
  const auth = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
  const from = process.env.TWILIO_VOICE_FROM?.trim() || (await serviceNumber(sid, auth));
  if (!from) return null;
  const params = new URLSearchParams({ To: to, From: from, Url: url, Timeout: '40', TimeLimit: '300', StatusCallback: statusCallback });
  if (machineDetection) params.set('MachineDetection', 'Enable');
  params.append('StatusCallbackEvent', 'completed');
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
    method: 'POST', headers: { authorization: auth, 'content-type': 'application/x-www-form-urlencoded' }, body: params,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${body?.message ?? ''}`.slice(0, 200));
  return body.sid;
}

export const newToken = () => token();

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

// ---------------- 电话里怎么说（2026-12-10 jimmy 纠正两次后的版本） ----------------
// 1) 对 HOA 以外的人不报 FretGone 的名字："我们是工具，像闹钟、像电话，不需要说自己是哪个牌子，
//    对方听到还要懵几秒。"所以以「某某 HOA 董事会的自动助理」说话。法规要求人工语音电话开头说明
//    发起方是谁；发起方是 HOA 董事会（用我们这个工具），这样说正好对。
// 2) 电话要像聊天："先简短大概介绍一下，然后询问一下，再按对方想了解的告诉细节，问对方最终态度。
//    电话主要像个闹钟，起通知作用；短信和邮件照发。"所以开场一句话 + 一个问题，之后每一轮
//    由模型根据对方说的话回答（只用下面给的事实），直到拿到接 / 不接 / 不要再打。

const shortWhat = (what) => String(what || 'an emergency').replace(/^test only\s*/i, '').split(/[.,;\n]/)[0].trim().slice(0, 70) || 'an emergency';
const sayDigits = (phone) => String(phone || '').replace(/\D/g, '').split('').join(' ');

/** 开场：一句话说明发生了什么，再问一个问题。 */
// 报修内容 → 两三个字的说法（电话开头用；完整内容在短信里）。
const LABELS = [
  [/leak|water|pipe|flood|burst|overflow|toilet|drain|sewage|sewer/i, 'Water leak'],
  [/fire|smoke/i, 'Fire damage'],
  [/gas/i, 'Gas problem'],
  [/power|electric|outlet|spark|breaker|outage|wiring|lights? out/i, 'Power problem'],
  [/lock|door|key|break-?in/i, 'Broken lock'],
  [/heat|furnace|boiler|freez/i, 'No heat'],
  [/roof|storm|tree|window|glass/i, 'Storm damage'],
];
export const shortLabel = (what) => (LABELS.find(([re]) => re.test(String(what || ''))) || [null, 'Emergency repair'])[1];

export function openingLine({ role, community, what, where, name }) {
  // jimmy 2026-12-10："开头这句话还是太冗长……极度精简，像闹钟。" 先报谁（HOA 名，法规要求开头说明发起方），
  // 再报什么事、在哪，最后一个问题。其余细节在短信里，对方问了再说。
  const c = String(community || 'Your HOA').trim();
  const who = /\b(hoa|condo|condominium|association|owners)$/i.test(c) ? c : `${c} HOA`;
  const place = where ? `, ${String(where).split(/[,;]/)[0].split(/\s+/).slice(0, 2).join(' ')}` : '';
  return role === 'vendor'
    ? `${who} here. ${shortLabel(what)}${place}. Can you take it?`
    : `${who} here${name ? `, ${String(name).split(' ')[0]}` : ''}. ${shortLabel(what)}${place}, no vendor yet. Can you handle it?`;
}

/** 模型这一轮能用的全部事实和目标。只陈述事实与目标，不给它写台词。 */
export function conversationSystem(f) {
  return [
    `You are on a live phone call as the ${f.community || 'association'} board's automated assistant. You speak for the board. You are a tool the board uses; do not mention any company or product name, and do not call yourself a representative.`,
    `You are calling ${f.role === 'vendor' ? `${f.name || 'an approved emergency vendor'}, a vendor the board approved for emergencies` : `${f.name || 'a director'}, a director of the board, because the approved vendor did not take the job or none fits`}.`,
    'Facts you may use (nothing else; if asked something not here, say you do not know and that the owner can answer):',
    `- What the owner reported: ${f.what || 'not given'}`,
    `- Where: ${f.where || 'not given'}`,
    `- Owner's phone: ${f.ownerPhone || 'not given'} (when you say a phone number, say the digits one by one: ${sayDigits(f.ownerPhone)})`,
    f.role === 'vendor' ? `- The board authorized emergency work up to ${f.cap ? `${f.cap} dollars` : 'its set limit'}; above that a director decides.` : `- The vendor spending limit is ${f.cap ? `${f.cap} dollars` : 'set by the board'}.`,
    '- The same details were just sent to them by text and email.',
    'Goal: get a clear answer: will they take it (accept), not take it (decline), or do they want no more of these calls (stop). Answer their questions briefly first if they ask. Ask again if their answer is unclear.',
    'Speak like a calm person on the phone: one or two short sentences per turn, plain words, no lists, no markdown.',
    'Reply with JSON only: {"say": "what you say next", "outcome": "accept" | "decline" | "stop" | "continue"}. Use accept/decline/stop only when they clearly said so; then "say" is a short closing line.',
  ].join('\n');
}

/** 模型回复 → {say, outcome}；解析不了就当继续问。 */
export function parseTurn(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  try {
    const j = JSON.parse(m ? m[0] : '');
    const outcome = ['accept', 'decline', 'stop', 'continue'].includes(j.outcome) ? j.outcome : 'continue';
    const say = String(j.say || '').replace(/[*_#`]/g, '').trim().slice(0, 400);
    return { say: say || 'Sorry, could you say that again?', outcome };
  } catch {
    return { say: 'Sorry, could you say that again?', outcome: 'continue' };
  }
}

/** 按键直接算（不问模型）：1 接、2 不接、9 不要再打。 */
export function digitOutcome(digits) {
  return digits === '1' ? 'accept' : digits === '2' ? 'decline' : digits === '9' ? 'stop' : null;
}

/** 短短一句明确的"是 / 不 / 别打了"：不用问模型（更快，模型出错时也不会听不懂"Yes"）。 */
export function clearAnswer(heard) {
  const s = ` ${String(heard || '').toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  if (s.trim().split(' ').length > 5) return null;
  if (/ (stop|don'?t call|do not call|no more calls) /.test(s)) return 'stop';
  if (/ (no|nope|can'?t|cannot|not available|busy) /.test(s)) return 'decline';
  if (/ (yes|yeah|yep|yup|sure|ok|okay|i'?ll take it|take it|on it|on my way|got it) /.test(s)) return 'accept';
  return null;
}

/** 一轮对话：先看按键和明确的一句话，再交给模型（generate 由调用方注入，便于测试）。 */
export async function nextTurn({ facts, history, heard, digits, generate }) {
  const d = digitOutcome(digits) || clearAnswer(heard);
  if (d) return { say: d === 'accept' ? 'Thank you. I will let the owner know now. Goodbye.' : d === 'decline' ? 'Understood, thank you. Goodbye.' : 'Okay, no more calls. Goodbye.', outcome: d };
  const messages = [
    ...history.map(t => ({ role: t.who === 'assistant' ? 'assistant' : 'user', content: t.text })),
    { role: 'user', content: heard || '(silence)' },
  ];
  const text = await generate({ system: conversationSystem(facts), messages });
  return parseTurn(text);
}

/** 旧接口：开场和退出语（留给语音信箱、已处理等一句话就挂的情况）。 */
export function callScript({ role, community, what, where, name }) {
  return { intro: openingLine({ role, community, what, where, name }), facts: '', ask: '' };
}

// ---------------- 链路自检用（2026-12-11，见 health.mjs） ----------------

function twilioAuth() {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const user = process.env.TWILIO_API_KEY_SID?.trim() || sid;
  const pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim();
  return sid && user && pass ? { sid, auth: `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}` } : null;
}

/** 我们收发短信、打电话用的号码（写进体检邮件，让人发 TEST）。 */
export async function ourNumber() {
  if (process.env.TWILIO_VOICE_FROM?.trim()) return process.env.TWILIO_VOICE_FROM.trim();
  const t = twilioAuth();
  return t ? serviceNumber(t.sid, t.auth) : null;
}

/** 号码还能不能打：Twilio Lookup v2 基础校验（免费）。查不了返回 null。 */
export async function phoneWorks(phone, fetchImpl = fetch) {
  const e164 = toE164(phone);
  if (!e164) return false;
  const t = twilioAuth();
  if (!t) return null;
  const res = await fetchImpl(`https://lookups.twilio.com/v2/PhoneNumbers/${encodeURIComponent(e164)}`, { headers: { authorization: t.auth } });
  if (!res.ok) return null;
  const data = await res.json().catch(() => ({}));
  return typeof data.valid === 'boolean' ? data.valid : null;
}

/** 发一条短信（运维报警、演练结果）。 */
export async function textTo(to, body) {
  const t = twilioAuth();
  if (!t) return null;
  return sendText(to, body, t.sid, t.auth);
}

/** Twilio 账户状态和余额（运维检查用）。 */
export async function twilioHealth(fetchImpl = fetch) {
  const t = twilioAuth();
  if (!t) return { ok: false, detail: 'Twilio is not configured' };
  const acc = await fetchImpl(`https://api.twilio.com/2010-04-01/Accounts/${t.sid}.json`, { headers: { authorization: t.auth } });
  const a = await acc.json().catch(() => ({}));
  if (!acc.ok || a.status !== 'active') return { ok: false, detail: `account ${a.status || acc.status}` };
  const bal = await fetchImpl(`https://api.twilio.com/2010-04-01/Accounts/${t.sid}/Balance.json`, { headers: { authorization: t.auth } });
  const b = await bal.json().catch(() => ({}));
  return { ok: true, balance: b.balance != null ? Number(b.balance) : null, currency: b.currency || 'USD' };
}
