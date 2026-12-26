// 打电话：交到网站 AI 手里的办事的轮子（jimmy 2026-12-26：“我们摆放轮子给它用”）。打给谁、问什么由它定；这里管能不能打、打了怎么接。
// 规矩：
// 1) 本人点头才打：代码把号码和要问的话原样写给他，他单独回一句 yes / 打吧才算。AI 说他同意了不算。
// 2) 号码必须是他自己说过的，AI 不许编。
// 3) AI 的声音按 TCPA 算预录语音，打手机和住宅座机要对方事先同意，所以只打查得出是企业的座机（线路类型加登记类型）；查不出就不打。
// 4) 只在对方当地工作日 10 点到 16 点打；同一个号码一天最多一次，一个人一天最多两次。
// 5) 开头就说自己是自动助理、替谁打的，不报 FretGone 的名字；不录音。
// 借用 fretgone.funnel_event：flow='office_call'，step=这个人的键，ref 是 asked / approved / calling / done / dropped。
import { base, newToken, startCall, toE164 } from './ai-call.mjs';
import { isBusinessHours } from './follow-up.mjs';

const line = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const digits = (v) => String(v ?? '').replace(/\D/g, '').slice(-10);
const pretty = (p) => p.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3');
const zh = (x) => /[\u4e00-\u9fff]/.test(x);

/** 企业座机才打：Twilio 号码查询，线路类型是座机一类，而且登记的是企业（免费电话本来就是企业的）。查不到就当不能打。 */
export async function isOfficeLine(phone, request = fetch) {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const user = process.env.TWILIO_API_KEY_SID?.trim() || sid, pass = process.env.TWILIO_API_KEY_SECRET?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim();
  if (!phone || !sid || !pass) return false;
  const res = await request(`https://lookups.twilio.com/v2/PhoneNumbers/${encodeURIComponent(phone)}?Fields=line_type_intelligence,caller_name`, { headers: { authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}` } }).catch(() => null);
  const data = res?.ok ? await res.json().catch(() => ({})) : {};
  const type = data?.line_type_intelligence?.type;
  return type === 'tollFree' || (['landline', 'fixedVoip'].includes(type) && data?.caller_name?.caller_type === 'BUSINESS');
}

/** AI 交来一通电话：查清能不能打，记成“等他点头”，把要给他看的那句话交回去。一个人同时只有一通在等。 */
export async function askCall(sql, key, ask, said, check = isOfficeLine) {
  const c = { who: line(ask.who, 120), phone: toE164(ask.number), ask: line(ask.ask, 400), name: line(ask.their_name, 100), home: line(ask.their_home, 160), state: line(ask.state, 40) };
  const missing = [!c.who && 'who', !ask.number && 'number', !c.ask && 'ask', !c.name && 'their_name', !c.state && 'state'].filter(Boolean);
  if (missing.length) return { called: false, missing };
  if (!c.phone) return { called: false, error: 'that is not a US phone number' };
  const heard = (String(said).match(/\+?[\d(][\d ().-]{8,}\d/g) ?? []).map(digits);
  if (!heard.includes(digits(c.phone))) return { called: false, error: 'they never gave this number' };
  if (!(await check(c.phone))) return { called: false, error: 'we can only call business landlines, and this number does not look like one' };
  await sql`update fretgone.funnel_event set ref = 'dropped' where flow = 'office_call' and step = ${key} and ref = 'asked'`;
  await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('office_call', ${key}, 'asked', ${JSON.stringify(c)})`;
  return { called: false, waiting_for: 'their yes', shown_to_them: askLine(c, zh(said)) };
}

/** 代码写给本人看的：打给谁、哪个号码、问什么。 */
export const askLine = (c, chinese = false) => chinese
  ? `要我们的 AI 助理打这通电话吗？打给 ${c.who}，${pretty(c.phone)}，替 ${c.name} 问：“${c.ask}”。同意就回一句“打吧”。`
  : `Should our AI assistant make this call? To ${c.who}, ${pretty(c.phone)}, for ${c.name}, asking: “${c.ask}” Reply YES and we call.`;

/** 单独一句同意才算；带条件、带别的话的都不算。 */
export const saysYes = (text) => /^\s*(?:yes|yes,? (?:please|call|call them|go ahead)|go ahead|call them|ok(?:ay)?,? call(?: them)?|打吧|可以打|同意|好的?，?打吧|是的?|可以)[\s.!。！]*$/i.test(String(text ?? ''));

/** 他点了头：那一通从“等点头”变成“可以打”。只认一天内问过的。回要打的那一通；没有在等的是 null。 */
export async function approveCall(sql, key) {
  const [row] = await sql`update fretgone.funnel_event set ref = 'approved' where id = (select id from fretgone.funnel_event where flow = 'office_call' and step = ${key} and ref = 'asked' and created_at > now() - interval '1 day' order by id desc limit 1) and ref = 'asked' returning detail`;
  return row ? JSON.parse(row.detail) : null;
}

/** 点头以后回他的话。 */
export const approvedLine = (c, now = new Date(), chinese = false) => isBusinessHours(c.state, now)
  ? (chinese ? `好，我们的 AI 助理几分钟内就打给 ${c.who}，对方说了什么会写在这里。` : `Our AI assistant is calling ${c.who} within a few minutes. What they say will show up here.`)
  : (chinese ? `好，对方现在不在办公时间。我们的 AI 助理下个工作日上午 10 点后打给 ${c.who}，对方说了什么会写在这里。` : `Their office is closed now. Our AI assistant calls ${c.who} on the next business day after 10 am, and what they say will show up here.`);

export const callOpening = (c) => `Hi, this is an automated assistant calling for ${c.name}${c.home ? ` at ${c.home}` : ''}. ${/[.?!]$/.test(c.ask) ? c.ask : `${c.ask}.`}`;

/** 每分钟一轮：点过头、对方在办公时间的，拨出去。拨不出去如实告诉他。 */
export async function officeCallClock({ sql, dial = startCall, now = new Date() }) {
  if (process.env.FRETGONE_AI_CALLS !== '1') return 0;
  const ready = await sql`select id, step, detail from fretgone.funnel_event where flow = 'office_call' and ref = 'approved' order by id limit 20`;
  let placed = 0;
  for (const r of ready) {
    const c = JSON.parse(r.detail);
    if (!isBusinessHours(c.state, now)) continue;
    const [{ same, mine }] = await sql`select count(*) filter (where strpos(detail, ${`"phone":"${c.phone}"`}) > 0)::int as same, count(*) filter (where step = ${r.step})::int as mine from fretgone.funnel_event where flow = 'office_call' and ref in ('calling', 'done') and id <> ${r.id} and strpos(detail, ${`"day":"${now.toISOString().slice(0, 10)}"`}) > 0`;
    if (same >= 1 || mine >= 2) continue;
    const token = newToken(), detail = JSON.stringify({ ...c, token, day: now.toISOString().slice(0, 10), turns: [] });
    const [mineNow] = await sql`update fretgone.funnel_event set ref = 'calling', detail = ${detail} where id = ${r.id} and ref = 'approved' returning id`;
    if (!mineNow) continue;
    const at = (s) => `${base()}/api/fretgone/followup/office?c=${token}&s=${s}`;
    const sid = await dial({ to: c.phone, url: at('answer'), statusCallback: at('status'), machineDetection: true }).catch((e) => { console.error('Office call failed:', r.id, e.message); return null; });
    if (sid) placed++;
    else await finish(sql, r.id, 'not placed');
  }
  return placed;
}

export const callByToken = async (sql, token) => {
  const [r] = await sql`select id, step, ref, detail from fretgone.funnel_event where flow = 'office_call' and strpos(detail, ${`"token":"${token}"`}) > 0 limit 1`;
  return r ? { id: r.id, key: r.step, open: r.ref === 'calling', ...JSON.parse(r.detail) } : null;
};
export const saveTurns = (sql, id, turns) => sql`update fretgone.funnel_event set detail = jsonb_set(detail::jsonb, '{turns}', ${JSON.stringify(turns)}::text::jsonb)::text where id = ${id}`;

/** 挂断：只收一次，把对方的原话写进发件表，由送达层告诉本人。 */
export async function finish(sql, id, result) {
  const [r] = await sql`update fretgone.funnel_event set ref = 'done' where id = ${id} and ref = 'calling' returning step, detail`;
  if (!r) return false;
  await sql`insert into fretgone.outbox (person_key, body, event) values (${r.step}, ${resultWords(JSON.parse(r.detail), result)}, ${`office_call:${id}`}) on conflict do nothing`;
  return true;
}

export function resultWords(c, result) {
  const said = (c.turns ?? []).filter((x) => x.who === 'them').map((x) => `“${x.text}”`), to = `${c.who}, ${pretty(c.phone)}`;
  if (said.length) return `Our AI assistant called ${to}. They said:\n${said.join('\n')}`;
  if (result === 'voicemail') return `Our AI assistant called ${to} and reached voicemail. It left your question.`;
  if (result === 'not placed') return `The call to ${to} did not go through on our side. Nobody was reached.`;
  return `Our AI assistant called ${to}. Nobody answered.`;
}
