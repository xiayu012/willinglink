// 打电话这只手的底下（jimmy 2026-12-26：“我们摆放轮子给它用”）。打给谁、说什么由网站 AI 定；这里管能不能打、打了怎么接。
// 现在是关着的：FRETGONE_PHONE_HAND=1 而且 FRETGONE_AI_CALLS=1 才开。第一次真打之前，电脑串要先问 jimmy。
// 规矩（时段和线路沿用 follow-up.mjs，同意和 ai-call.mjs 一样不靠 AI 转述）：
// 1) 本人点头才打：代码把号码和要说的话写成确认信寄给他，他从那个邮箱回一个词 yes（发信域名核验过）才算。
// 2) 号码必须是他自己说过的。
// 3) AI 的声音按 TCPA 算预录语音，打手机和住宅座机要对方事先同意，所以只打查得出是企业的座机（免费电话算）；查不出就不打。
// 4) 只在对方当地工作日 10 点到 16 点打；同一个号码一天最多一次，一个人一天最多两次。时区不认识的属地不打。
// 5) 开头就说自己是自动助理、替谁打的，不报 FretGone 的名字；不录音。
// 借用 fretgone.funnel_event：flow='phone_call'，step=这个人的键，ref 是 asked → approved → calling → ended → done（或 dropped）。
import { randomBytes } from 'node:crypto';
import { base, newToken, startCall } from './ai-call.mjs';
import { isBusinessHours } from './follow-up.mjs';
import { readGoAhead } from './owner-survey-reply.mjs';

export const phoneHandOn = () => process.env.FRETGONE_PHONE_HAND === '1' && process.env.FRETGONE_AI_CALLS === '1';

const TAG = /\[FG-PC-([a-f0-9]{10})\]/i;
export const phoneReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const newPhoneRef = () => randomBytes(5).toString('hex');
export const prettyPhone = (p) => p.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3');

/** 企业座机才打：Twilio 号码查询，座机一类而且登记的是企业（免费电话本来就是企业的）。查不到当不能打。 */
export async function isOfficeLine(phone, request = fetch) {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const user = process.env.TWILIO_API_KEY_SID?.trim() || sid, pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!phone || !sid || !pass) return false;
  const res = await request(`https://lookups.twilio.com/v2/PhoneNumbers/${encodeURIComponent(phone)}?Fields=line_type_intelligence,caller_name`, { headers: { authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}` } }).catch(() => null);
  const data = res?.ok ? await res.json().catch(() => ({})) : {};
  const type = data?.line_type_intelligence?.type;
  return type === 'tollFree' || (['landline', 'fixedVoip'].includes(type) && data?.caller_name?.caller_type === 'BUSINESS');
}

/** 电话里说的第一段。 */
export const callOpening = (c) => `Hi, this is an automated assistant calling for ${c.name}${c.home ? ` at ${c.home}` : ''}. ${/[.?!]$/.test(c.message) ? c.message : `${c.message}.`}`;

/** 通话中模型能用的事实和目标（不写台词）。 */
export const callSystem = (c) => [
  `You are on a live phone call as ${c.name}'s assistant, calling ${c.who}. You are a tool ${c.name} uses: do not mention any company or product name.`,
  `${c.kind === 'tell' ? 'Tell them' : 'Ask them'}: "${c.message}". Home: ${c.home || 'not given'}. You know nothing else; do not add facts, promises or threats.`,
  `Goal: ${c.kind === 'tell' ? 'they have heard it; note anything they say back' : 'a concrete answer or a date, and who will send it'}. Be polite and brief: one or two short sentences per turn.`,
  'Reply with JSON only: {"say": "...", "outcome": "answered" | "refused" | "continue"}. "answered" or "refused" ends the call; then "say" is a short thank-you and goodbye.',
].join('\n');

export const confirmCallMail = (ref, c) => ({
  subject: `Reply YES and we call ${c.who} [FG-PC-${ref}]`,
  body: [
    'Our AI assistant can make this phone call for you:', '',
    `To: ${c.who}, ${prettyPhone(c.phone)}`,
    `It will say: “${callOpening(c)}”`, '',
    'Reply to this email with the single word YES and we call. Reply STOP to drop it. Nothing is dialed until you say yes.',
    'We call on a weekday between 10 am and 4 pm their time. The call is not recorded, and what they say comes back to you.',
  ].join('\n'),
});

/** 带 [FG-PC] 的来信：只认本人。回 true 表示这封归它了。 */
export async function handlePhoneCallMail({ db, send, subject, body, sender, signed = false, auto = false }) {
  const ref = phoneReference(subject);
  if (!ref || !sender) return false;
  const [row] = await db`select id, ref, detail, created_at from fretgone.funnel_event where flow = 'phone_call' and strpos(detail, ${`"confirm":"${ref}"`}) > 0 limit 1`;
  if (!row) return true;
  const c = JSON.parse(row.detail);
  if (sender !== c.email || auto) return true;
  const say = (title, line) => send(sender, { subject: `${title} [FG-PC-${ref}]`, body: line }).catch((e) => console.error('Phone call note failed:', e.message));
  if (!signed) { await say('Not called yet', 'We could not confirm that this email came from you, so no call was made. Please send yes again from the address we wrote to.'); return true; }
  const go = readGoAhead(body);
  if (go === 'stop') {
    const [off] = await db`update fretgone.funnel_event set ref = 'dropped' where id = ${row.id} and ref in ('asked', 'approved') returning id`;
    if (off) await say('Dropped', 'Done. No call will be made.');
    return true;
  }
  if (row.ref !== 'asked') return true;
  if (go !== 'send') { await say('Not called yet', 'To have us call, reply with the single word yes. To drop it, reply stop. To change the words, say so in the chat where you asked.'); return true; }
  if (Date.now() - new Date(row.created_at).getTime() > 7 * 864e5) { await say('Not called', 'That request is more than a week old, so we dropped it. Ask again and we will set it up.'); return true; }
  const [yes] = await db`update fretgone.funnel_event set ref = 'approved' where id = ${row.id} and ref = 'asked' returning id`;
  if (yes) await say('Calling', `Our AI assistant calls ${c.who} on a weekday between 10 am and 4 pm their time, and what they say comes back to you.`);
  return true;
}

export const callByToken = async (sql, token) => {
  const [r] = await sql`select id, ref, detail from fretgone.funnel_event where flow = 'phone_call' and strpos(detail, ${`"token":"${token}"`}) > 0 limit 1`;
  return r ? { id: r.id, open: r.ref === 'calling', ...JSON.parse(r.detail) } : null;
};
export const saveTurns = (sql, id, turns) => sql`update fretgone.funnel_event set detail = jsonb_set(detail::jsonb, '{turns}', ${JSON.stringify(turns)}::text::jsonb)::text where id = ${id}`;
/** 挂断：只记一次结果，告诉本人归收信程序（phoneCallClock）。 */
export const endCall = (sql, id, result) => sql`update fretgone.funnel_event set ref = 'ended', detail = jsonb_set(detail::jsonb, '{result}', ${JSON.stringify(result)}::text::jsonb)::text where id = ${id} and ref = 'calling'`;

export function resultWords(c) {
  const said = (c.turns ?? []).filter((x) => x.who === 'them').map((x) => `“${x.text}”`), to = `${c.who}, ${prettyPhone(c.phone)}`;
  if (said.length) return `Our AI assistant called ${to}. They said:\n${said.join('\n')}`;
  if (c.result === 'voicemail') return `Our AI assistant called ${to} and reached voicemail. It left your message.`;
  if (c.result === 'not placed') return `The call to ${to} did not go through on our side. Nobody was reached.`;
  return `Our AI assistant called ${to}. Nobody answered.`;
}

/** 结果像回信一样回到这件事里：记一条待办，AI 在原对话里接着走一步（due-step.ts）。 */
async function backToMatter(sql, row, c, step) {
  const key = row.step, mail = key.startsWith('email:');
  const extra = {};
  if (mail) {
    // 邮件的卷宗按往来存：取他开口要打这通电话前后最新的那一份。
    const [f] = await sql`select step from fretgone.funnel_event where flow = 'case_file' and starts_with(step, ${`${key} `}) and created_at <= ${row.created_at}::timestamptz + interval '15 minutes' order by id desc limit 1`;
    if (f) extra.thread = String(f.step).slice(key.length + 1);
  } else if (!key.startsWith('web:')) return;
  const letter = `Phone call to ${c.who} for ${c.name}: ${c.message}`;
  const [made] = await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${key}, 'waiting', ${JSON.stringify({ case: `phone-${row.id}`, letter, reply: resultWords(c), ...extra })}) returning id::int as id`;
  step?.({ ...(mail ? { who: key.slice(6) } : { vid: key.slice(4) }), id: made.id });
}

/** 收信程序每轮一次：点过头、对方在办公时间的拨出去；打完的把对方原话寄给本人、接回原对话。 */
export async function phoneCallClock({ sql, send, step = /** @type {((due: { vid?: string, who?: string, id: number }) => unknown) | undefined} */ (undefined), dial = startCall, now = new Date() }) {
  // 打过的结果照样要交给本人，开关中途关了也一样。
  const ended = await sql`update fretgone.funnel_event set ref = 'done' where flow = 'phone_call' and ref = 'ended' returning id, step, detail, created_at`;
  for (const r of ended) {
    const c = JSON.parse(r.detail);
    await send(c.email, { subject: `Your phone call to ${c.who} [FG-PC-${c.confirm}]`, body: resultWords(c) }).catch((e) => console.error('Phone result mail failed:', r.id, e.message));
    await backToMatter(sql, r, c, step).catch((e) => console.error('Phone result to chat failed:', r.id, e.message));
  }
  if (!phoneHandOn()) return 0;
  // Twilio 一小时没告诉我们结果的，当没人接。
  for (const r of await sql`select id, detail from fretgone.funnel_event where flow = 'phone_call' and ref = 'calling'`) {
    if (now.getTime() - (JSON.parse(r.detail).at ?? 0) > 36e5) await endCall(sql, r.id, 'no answer');
  }
  const day = now.toISOString().slice(0, 10);
  let placed = 0;
  for (const r of await sql`select id, step, detail from fretgone.funnel_event where flow = 'phone_call' and ref = 'approved' order by id limit 20`) {
    const c = JSON.parse(r.detail);
    if (!isBusinessHours(c.state, now)) continue;
    const [{ same, mine }] = await sql`select count(*) filter (where strpos(detail, ${`"phone":"${c.phone}"`}) > 0)::int as same, count(*) filter (where step = ${r.step})::int as mine from fretgone.funnel_event where flow = 'phone_call' and id <> ${r.id} and strpos(detail, ${`"day":"${day}"`}) > 0`;
    if (same >= 1 || mine >= 2) continue;
    const token = newToken(), detail = JSON.stringify({ ...c, token, day, at: now.getTime(), turns: [] });
    const [claimed] = await sql`update fretgone.funnel_event set ref = 'calling', detail = ${detail} where id = ${r.id} and ref = 'approved' returning id`;
    if (!claimed) continue;
    const at = (s) => `${base()}/api/fretgone/phone-call?c=${token}&s=${s}`;
    const sid = await dial({ to: c.phone, url: at('answer'), statusCallback: at('status'), machineDetection: true }).catch((e) => { console.error('Phone call failed:', r.id, e.message); return null; });
    if (sid) placed++;
    else await endCall(sql, r.id, 'not placed');
  }
  return placed;
}
