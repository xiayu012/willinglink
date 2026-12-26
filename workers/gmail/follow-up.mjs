// 让物业回话（2026-12-10，重读 Reddit 案例 1yejsic：RI 业主的物业电话没有语音信箱、邮件不回，
// 预算半年没人见过，停车场没修完、雪只扫了三分之二）。
//
// 设计（"谁最快能办成"）：物业办公室才是能答复的一方，它不回邮件，就由业主的自动助理去打它的办公电话。
// 1. 业主从首页发来带 [FG-FU-xxxx] 的邮件：物业邮箱、办公电话、要什么（一句话）。
// 2. 我们马上替业主把这句话发给物业（业主收到一份副本），物业回这封信就转给业主。
// 3. 两个工作日没回：业主的自动助理在物业当地的工作时间打它的办公电话，问一句"什么时候能给"，
//    把对方的回答记下、发给业主。没人接就下一个工作日再打一次，然后停。
// 电话规则：只打企业座机。AI 语音按 TCPA 算人工语音，打手机要事先同意，打企业座机不需要；
// 所以打之前用 Twilio 号码查询看线路类型，只有 landline / fixedVoip / tollFree 才打，其它只发邮件。
// 对外以「某某业主的助理」说话，不报 FretGone 的名字（我们是业主手里的工具）。
import { human } from './dates.mjs';
import { everyHomeUrl } from './every-home-link.mjs';
import { countNode } from './path-node.mjs';
import { isAutoReply, replyKind, stepsAfterReply } from './reply-steps.mjs';
import { replyStep, tappedFrom } from './escalation.mjs';
import { ownerRequestLetter } from './owner-request-letter.mjs';
import { typesInAsk } from './received-records.mjs';
import { addDays, stripForward } from './fine-dispute.mjs';
// postgres 的 date 列回来是 Date 对象，String(d).slice(0,10) 会变成 "Fri Dec 11"（2026-12-11 全流程实测发现）。
const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || '').slice(0, 10));
import { base, newToken, startCall, toE164 } from './ai-call.mjs';

const TAG = /\[FG-FU-([a-z0-9]{6,12})\]/i;
export const followUpReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
// 2026-12-10 jimmy：业主是有动力的一方，信应该由业主自己写给物业（抄送我们），不是先写给我们、再由我们转达。
// 新版首页草稿的主题："Owner request — Rhode Island [FG-FU-…]"，收件人是物业、抄送我们。
// 忘了抄送、事后把寄出的信转发给我们（"Fwd: Owner request — …"）也算，物业邮箱从转发头里的 To: 取。
export const isDirectOpening = (subject) => /^Owner request\s*[—–-]\s*.+\[FG-FU-[a-z0-9]{6,12}\]\s*$/i.test(stripForward(subject));
export const directState = (subject) => stripForward(subject).match(/^Owner request\s*[—–-]\s*(.+?)\s*\[FG-FU-/i)?.[1]?.trim() || null;

/** 业主写给物业的那封信（首页草稿的格式）里取出要的东西。物业邮箱从收件人里取。
 * @param {string} body
 * @param {{ sender?: string, recipients?: string[], mailbox?: string }} [opts] */
export function parseDirectBody(body, { sender, recipients = [], mailbox = 'contact@fretgone.com' } = {}) {
  const text = String(body || '').replace(/\r\n?/g, '\n');
  const own = text.match(/I own\s+(.+?)\s+in\s+(.+?)\.\s*$/im);
  const need = text.match(/^\s*My request:[ \t]*(.+(?:\n(?!\s*\n).+)*)/im)?.[1]?.replace(/\s+/g, ' ').trim() || '';
  const phone = text.match(/tried (?:calling )?your office at\s+([+()\d][\d ()+.-]{6,20}\d)/i)?.[1]?.trim() || '';
  const lines = text.split('\n');
  const thanks = lines.findIndex(l => /^\s*(thank you|thanks|best|regards)[,.!]?\s*$/i.test(l));
  const name = thanks >= 0 ? (lines.slice(thanks + 1).find(l => l.trim()) || '').trim().slice(0, 100) : '';
  const others = (list) => list.map(x => String(x).toLowerCase()).find(x => x !== sender && x !== mailbox) || '';
  // 转发的信：收件人只有我们，物业在转发头那行 "To: …" 里。
  const forwardedTo = text.match(/^\s*To:\s*(.+)$/im)?.[1]?.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
  const manager = others(recipients) || others(forwardedTo);
  const clean = (v) => (/^\[.*\]$/.test(v) ? '' : v);
  return { managerEmail: manager, managerPhone: clean(phone), need: /^\[.*\]$/.test(need) ? '' : need.slice(0, 300), name: clean(name), home: clean(own?.[1]?.trim() || ''), hoaName: clean(own?.[2]?.trim() || '') };
}

export const isFollowUpOpening = (subject) => /^Get the manager to answer\s*[—–-]\s*.+\[FG-FU-[a-z0-9]{6,12}\]\s*$/i.test(String(subject || '').trim());
/** 首封主题里的州："Get the manager to answer — Rhode Island [FG-FU-…]"。 */
export const followUpState = (subject) => String(subject || '').match(/^Get the manager to answer\s*[—–-]\s*(.+?)\s*\[FG-FU-/i)?.[1]?.trim() || null;

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

export function parseFollowUpBody(body) {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const field = (label, max = 300) => {
    const i = lines.findIndex(l => new RegExp(`^\\s*${label}:`, 'i').test(l));
    if (i < 0) return '';
    let v = lines[i].replace(new RegExp(`^\\s*${label}:[ \\t]*`, 'i'), '').trim();
    for (const next of lines.slice(i + 1)) {
      if (!next.trim() || /^\s*[A-Z][^:\n]{0,80}:/.test(next)) break;
      v = `${v} ${next.trim()}`.trim();
    }
    return v.length > max ? v.slice(0, max) : v;
  };
  return {
    hoaName: field('HOA name', 120),
    managerEmail: (field('Manager email').match(EMAIL)?.[0] || '').toLowerCase(),
    managerPhone: field('Manager office phone', 40),
    need: field('What you need[^:]*', 300),
    name: field('Your name', 100),
    home: field('Your home[^:]*', 150),
  };
}

// 物业所在州的时区（每州取主要时区）；只用来判断"现在是不是对方的工作时间"。
const TZ = {
  Hawaii: 'Pacific/Honolulu', Alaska: 'America/Anchorage',
  California: 'America/Los_Angeles', Washington: 'America/Los_Angeles', Oregon: 'America/Los_Angeles', Nevada: 'America/Los_Angeles',
  Arizona: 'America/Phoenix', Colorado: 'America/Denver', Utah: 'America/Denver', 'New Mexico': 'America/Denver', Idaho: 'America/Boise', Montana: 'America/Denver', Wyoming: 'America/Denver',
  Texas: 'America/Chicago', Illinois: 'America/Chicago', Minnesota: 'America/Chicago', Wisconsin: 'America/Chicago', Missouri: 'America/Chicago', Iowa: 'America/Chicago', Kansas: 'America/Chicago', Nebraska: 'America/Chicago', Oklahoma: 'America/Chicago', Arkansas: 'America/Chicago', Louisiana: 'America/Chicago', Mississippi: 'America/Chicago', Alabama: 'America/Chicago', Tennessee: 'America/Chicago', 'North Dakota': 'America/Chicago', 'South Dakota': 'America/Chicago',
};
export const stateZone = (state) => TZ[state] || 'America/New_York';

/** 对方当地是不是工作时间：周一到周五 10:00–16:00。 */
export function isBusinessHours(state, now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: stateZone(state), weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(now).map(p => [p.type, p.value]));
  const hour = Number(parts.hour) % 24;
  return !['Sat', 'Sun'].includes(parts.weekday) && hour >= 10 && hour < 16;
}

/** 下一个工作日。 */
export function nextBusinessDay(day) {
  let d = addDays(day, 1);
  while ([0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay())) d = addDays(d, 1);
  return d;
}

/** 两个工作日之后（跳过周末）。 */
export function twoBusinessDaysAfter(day) {
  let d = day, n = 0;
  while (n < 2) {
    d = addDays(d, 1);
    const wd = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (wd !== 0 && wd !== 6) n++;
  }
  return d;
}

const subj = (ref, what) => `${what} [FG-FU-${ref}]`;

/** 发给物业的那封：短，一件事，请直接回这封信。 */
export function managerEmail(ref, c) {
  return {
    subject: subj(ref, `Owner request from ${c.home || 'an owner'}${c.hoa_name ? `, ${c.hoa_name}` : ''}`),
    body: [
      'Hello,',
      '',
      `${c.owner_name || 'An owner'} (${c.home || 'owner'}) asks:`,
      '',
      c.need,
      '',
      'Please reply to this email with an answer or a date.',
      '',
      `Sent for ${c.owner_name || 'the owner'}. Your reply goes to them.`,
    ].join('\n'),
  };
}

export function ownerAck(ref, c, missing) {
  return {
    subject: subj(ref, missing.length ? 'We need one more thing' : 'Sent to your manager'),
    body: missing.length
      ? `We could not send it yet. Missing: ${missing.join(', ')}. Send the request again from the homepage with it filled in.\n\nFretGone`
      : [
          `We sent your request to ${c.manager_email}. A copy is below.`,
          '',
          c.callable
            ? `If they have not answered by ${c.call_due}, your assistant will call their office (${c.manager_phone}) during business hours and email you what they say.`
            : `If they have not answered by ${c.call_due}, we will email you a follow-up you can send.${c.manager_phone ? ' We can only call office landlines, and this number does not look like one.' : ''}`,
          '',
          'Reply DONE any time if it is resolved.',
          '',
          '---',
          managerEmail(ref, c).body,
          '---',
          '',
          'FretGone',
        ].join('\n'),
  };
}

/** 业主自己发给物业之后，回业主一句：什么时候、怎么跟进。 */
export function directAck(ref, c, missing) {
  return {
    subject: subj(ref, missing.length ? 'Something is missing' : 'Got it'),
    body: missing.length
      ? `We can't follow up: ${missing.join(' and ')} is missing. Send it again from the homepage.\n\nFretGone`
      : [
          c.callable
            ? `No reply by ${c.call_due}? Our AI calls ${c.manager_phone} and emails you what they say.`
            : `No reply by ${c.call_due}? We send you a follow-up letter.${c.manager_phone ? " We only call office landlines, and we couldn't confirm that number is one." : ''}`,
          '',
          c.callable ? "If they answer you directly, reply DONE so we don't call." : 'If they answer you directly, reply DONE.',
          '',
          'FretGone',
        ].join('\n'),
  };
}

export function relayToOwner(ref, text, c = /** @type {{ manager_email?: string }} */ ({})) {
  const after = stepsAfterReply(replyKind(text), { to: c.manager_email ? [c.manager_email] : [] });
  return { subject: subj(ref, 'Your manager replied'), body: `Your manager replied:\n\n${String(text).slice(0, 3000)}\n\n${after.length ? after.join('\n') : 'Reply DONE if this resolves it.'}\n\nFretGone` };
}

/** 问的是文件、对方一直没给：给他一个填好的页面，把“我问过、还没收到”发给每一户（2026-12-23）。问别的事（修东西、约时间）不加，
 *  电话里已经答了话的也不加：那时说“还没收到”会把人家冤枉了。 */
const everyHome = (ref, c) => {
  const url = typesInAsk(c.need).length ? everyHomeUrl(`FU:${ref}`) : '';
  return url ? ['', 'If this concerns the other owners too, ask every home. This page is filled in with what you asked for and when. You choose the question, and nothing goes out until you send it:', url] : [];
};

export function callResultEmail(ref, c, turns, result) {
  const said = turns.filter(t => t.who === 'them').map(t => `- ${t.text}`);
  return {
    subject: subj(ref, result === 'no answer' ? 'Called your manager: no answer' : 'Called your manager'),
    body: [
      result === 'no answer'
        ? `Our AI called ${c.manager_phone}. No answer.${c.calls_made < 2 ? ' It tries once more next business day.' : ''}`
        : `Our AI called ${c.manager_phone}. They said:`,
      ...(said.length ? ['', ...said] : []),
      ...(result === 'no answer' && c.calls_made >= 2 ? everyHome(ref, c) : []),
      '',
      'Reply DONE when it is resolved.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function followUpLetter(ref, c) {
  return {
    subject: subj(ref, 'No reply yet: send this'),
    body: [
      'No reply yet. Send this from your own email:',
      '',
      '---',
      `On ${human(c.emailed_on)} I asked: ${c.need}`,
      '',
      'I have not heard back. Please reply within 5 business days.',
      '',
      c.owner_name || '[Your name]',
      '---',
      ...everyHome(ref, c),
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 电话开场：一句话，以业主的助理说话。 */
export function followUpOpening(c) {
  return `Hi, I'm calling for ${c.owner_name || 'an owner'}${c.home ? ` at ${c.home}` : ''}${c.hoa_name ? `, ${c.hoa_name}` : ''}. They emailed on ${human(c.emailed_on)} and have no answer yet. When can they expect it?`;
}

/** 模型这一轮能用的事实和目标（不写台词）。 */
export function followUpSystem(c) {
  return [
    `You are on a live phone call as ${c.owner_name || 'an owner'}'s assistant, calling their HOA management office${c.hoa_name ? ` for ${c.hoa_name}` : ''}. You are a tool the owner uses: do not mention any company or product name.`,
    `Facts: on ${human(c.emailed_on)} the owner emailed ${c.manager_email} asking: "${c.need}". No reply yet. Owner's home: ${c.home || 'not given'}.`,
    'Goal: get a concrete answer or a date, and who will send it. If they ask for the request again, say it is in their email from that date. Be polite and brief: one or two short sentences per turn.',
    'Reply with JSON only: {"say": "...", "outcome": "answered" | "refused" | "continue"}. "answered" when they gave an answer, a date, or said they will send it; then "say" is a short thank-you and goodbye.',
  ].join('\n');
}

/** 线路类型：只打企业座机一类。Twilio Lookup v2 line_type_intelligence；查不到就当不能打。 */
export async function isCallableLine(phone, fetchImpl = fetch) {
  const e164 = toE164(phone);
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const user = process.env.TWILIO_API_KEY_SID?.trim() || sid;
  const pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!e164 || !sid || !pass) return false;
  const res = await fetchImpl(`https://lookups.twilio.com/v2/PhoneNumbers/${encodeURIComponent(e164)}?Fields=line_type_intelligence`, {
    headers: { authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}` },
  }).catch(() => null);
  const data = res?.ok ? await res.json().catch(() => ({})) : {};
  return ['landline', 'fixedVoip', 'tollFree'].includes(data?.line_type_intelligence?.type);
}

export function parseOwnerReply(text) {
  return /^\s*(done|resolved|closed|fixed|thanks,? (it'?s )?done)\b/i.test(String(text || '').split('\n').find(l => l.trim()) || '') ? 'done' : null;
}

// ---------------- 收信程序接线 ----------------

export async function handleFollowUpMail({ ref, subject, body, sender, recipients = [], signed = false }, { db, sendPlain, replyText, mailbox, today, checkLine = isCallableLine, step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  if (!sender || sender === mailbox) return;
  const event = (step, detail) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('follow_up', ${step}, ${ref}, ${detail ?? null})`.catch(() => {});
  if (isDirectOpening(subject)) {
    const state = directState(subject);
    const p = parseDirectBody(body, { sender, recipients, mailbox });
    const missing = [];
    if (!p.managerEmail) missing.push("your manager's email in the To line");
    if (!p.need) missing.push('your request');
    const callable = p.managerPhone ? await checkLine(p.managerPhone).catch(() => false) : false;
    const c = { manager_email: p.managerEmail, manager_phone: p.managerPhone, callable, call_due: twoBusinessDaysAfter(today) };
    const created = await db`insert into fretgone.follow_up_case (reference, owner_email, owner_name, home, state, hoa_name, manager_email, manager_phone, need, callable, call_due, emailed_on, stage, direct)
      values (${ref}, ${sender}, ${p.name || null}, ${p.home || null}, ${state || null}, ${p.hoaName || null}, ${p.managerEmail || null}, ${p.managerPhone || null}, ${p.need || null}, ${callable}, ${c.call_due}, ${today}, ${missing.length ? 'incomplete' : 'waiting'}, true)
      on conflict do nothing returning reference`;
    if (!created.length) return;
    await sendPlain(sender, directAck(ref, c, missing)).catch(() => {});
    await event(missing.length ? 'incomplete' : 'owner_emailed_manager', callable ? 'landline' : 'email_only');
    if (!missing.length) await countNode(db, 'office/email', 'reached', ref);
    return;
  }
  if (isFollowUpOpening(subject)) {
    const state = followUpState(subject);
    const p = parseFollowUpBody(body);
    const missing = [];
    if (!p.managerEmail) missing.push("the manager's email");
    if (!p.need) missing.push('what you need');
    const callable = p.managerPhone ? await checkLine(p.managerPhone).catch(() => false) : false;
    const c = { owner_name: p.name, home: p.home, hoa_name: p.hoaName, manager_email: p.managerEmail, manager_phone: p.managerPhone, need: p.need, callable, call_due: twoBusinessDaysAfter(today), emailed_on: today };
    const created = await db`insert into fretgone.follow_up_case (reference, owner_email, owner_name, home, state, hoa_name, manager_email, manager_phone, need, callable, call_due, emailed_on, stage)
      values (${ref}, ${sender}, ${p.name || null}, ${p.home || null}, ${state || null}, ${p.hoaName || null}, ${p.managerEmail || null}, ${p.managerPhone || null}, ${p.need || null}, ${callable}, ${c.call_due}, ${today}, ${missing.length ? 'incomplete' : 'waiting'})
      on conflict do nothing returning reference`;
    if (!created.length) return;
    if (!missing.length) await sendPlain(p.managerEmail, managerEmail(ref, c)).catch(e => console.error('Follow-up email failed:', ref, e.message));
    await sendPlain(sender, ownerAck(ref, c, missing)).catch(() => {});
    await event(missing.length ? 'incomplete' : 'manager_emailed', callable ? 'landline' : 'email_only');
    if (!missing.length) await countNode(db, 'office/email', 'reached', ref);
    return;
  }
  const [c] = await db`select * from fretgone.follow_up_case where reference=${ref} and stage <> 'closed'`;
  if (!c) return;
  const text = replyText(body);
  if (sender === c.owner_email) {
    if (parseOwnerReply(text) === 'done') {
      await db`update fretgone.follow_up_case set stage='closed' where reference=${ref}`;
      await sendPlain(sender, { subject: subj(ref, 'Closed'), body: 'Closed. We will not contact your manager about this again.\n\nFretGone' }).catch(() => {});
      await event('closed');
      if (c.stage !== 'incomplete') await countNode(db, c.calls_made > 0 ? 'office/call' : c.stage === 'letter_sent' ? 'office/second-email' : 'office/email', 'closed', ref);
    }
    return;
  }
  // 物业（或任何别人）回了这封信：停止催办电话；业主自己发的信，物业 Reply All 时业主已经收到了，不再转一遍。
  if (text) {
    await db`update fretgone.follow_up_case set stage='answered', replied_at=now() where reference=${ref}`;
    if (!c.direct) await sendPlain(c.owner_email, relayToOwner(ref, text, c)).catch(() => {});
    await event('manager_replied');
    // 接回点出那封信的网页对话。和升级接力一样：只认收信的物业本人、发信域名核验过、不是自动回复。
    if (signed && sender === c.manager_email && !isAutoReply(body)) await replyStep(db, webCase(c), sender, String(text).slice(0, 2000), step);
  }
}

/** 网页对话接着走要用的两样：案号、那封信（首页催办信按案子里记的几栏重拼）。 */
const webCase = (c) => ({ reference: c.reference, letter: ownerRequestLetter({ request: c.need || '', phone: c.manager_phone || '', home: c.home || '', hoaName: c.hoa_name || '', name: c.owner_name || '' }) });

/** 两次都没人接时对话里给用户看的固定话（不叫模型）。 */
export const noAnswerNote = (c) => `Our AI called your manager's office${c.manager_phone ? ` at ${c.manager_phone}` : ''} twice and nobody answered. If they have answered you since, tell me what they said.`;

/** 到期没回：能打就在对方工作时间打（最多两次）；不能打就给业主一封跟进信。 */
export async function followUpClock({ sql, sendPlain, today, call }) {
  const due = await sql`select * from fretgone.follow_up_case where stage='waiting' and call_due <= ${today}`;
  for (const c of due) {
    if (!c.callable) {
      const moved = await sql`update fretgone.follow_up_case set stage='letter_sent' where reference=${c.reference} and stage='waiting' returning reference`;
      if (moved.length) {
        await sendPlain(c.owner_email, followUpLetter(c.reference, { ...c, emailed_on: ymd(c.emailed_on) })).catch(() => {});
        await countNode(sql, 'office/email', 'ignored', c.reference);
        await countNode(sql, 'office/second-email', 'reached', c.reference);
      }
      continue;
    }
    if (!isBusinessHours(c.state)) continue;
    const claimed = await sql`update fretgone.follow_up_case set stage='calling', calls_made=calls_made + 1 where reference=${c.reference} and stage='waiting' returning reference`;
    if (claimed.length) {
      await call(c).catch(e => console.error('Follow-up call failed:', c.reference, e.message));
      await countNode(sql, 'office/email', 'ignored', c.reference);
      await countNode(sql, 'office/call', 'reached', c.reference);
    }
  }
}

/** 打催办电话：记一行，叫 Twilio 拨；TwiML 由网站 /api/fretgone/followup/call 给出。 */
export async function placeFollowUpCall(sql, c) {
  if (process.env.FRETGONE_AI_CALLS !== '1') throw new Error('AI calls are off');
  const to = toE164(c.manager_phone);
  if (!to) throw new Error('bad phone');
  const t = newToken();
  await sql`insert into fretgone.follow_up_call (token, reference, phone) values (${t}, ${c.reference}, ${to})`;
  const url = `${base()}/api/fretgone/followup/call?c=${t}&s=answer`;
  const sid = await startCall({ to, url, statusCallback: `${base()}/api/fretgone/followup/call?c=${t}&s=status` });
  await sql`update fretgone.follow_up_call set call_sid=${sid}, status='ringing' where token=${t}`;
  return t;
}

/** 电话结束（网站只改库）：把对方说的话发给业主；没人接且只打过一次，就下一个工作日再打。 */
export async function followUpCallResultClock({ sql, sendPlain, today, step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const done = await sql`update fretgone.follow_up_call set owner_told_at=now()
    where result is not null and owner_told_at is null returning token, reference, result, turns`;
  for (const r of done) {
    const [c] = await sql`select * from fretgone.follow_up_case where reference=${r.reference}`;
    if (!c) continue;
    const turns = Array.isArray(r.turns) ? r.turns : [];
    const noAnswer = !turns.some(t => t.who === 'them');
    if (noAnswer && c.calls_made < 2) await sql`update fretgone.follow_up_case set stage='waiting', call_due=${nextBusinessDay(today)} where reference=${r.reference} and stage='calling'`;
    else await sql`update fretgone.follow_up_case set stage='called' where reference=${r.reference} and stage='calling'`;
    if (noAnswer && c.calls_made >= 2) await countNode(sql, 'office/call', 'ignored', r.reference);
    await sendPlain(c.owner_email, callResultEmail(r.reference, { ...c, emailed_on: ymd(c.emailed_on) }, turns, noAnswer ? 'no answer' : r.result)).catch(() => {});
    // 结果也接回原对话：对方说了话，和“对方回信到了”走同一条路；两次没人接，写一句固定话进发件表。
    try {
      if (!noAnswer) {
        const said = turns.filter(t => t.who === 'them').map(t => `- ${t.text}`).join('\n');
        await replyStep(sql, webCase(c), `call:${r.token}`, said, step);
      } else if (c.calls_made >= 2) {
        const tap = await tappedFrom(sql, r.reference);
        if (tap) await sql`insert into fretgone.outbox (person_key, body, event) values (${`web:${tap.vid}`}, ${noAnswerNote(c)}, ${`call_no_answer:${r.reference}`}) on conflict do nothing`;
      }
    } catch (e) {
      console.error('Call result to chat failed:', r.reference, e.message);
    }
  }
}
