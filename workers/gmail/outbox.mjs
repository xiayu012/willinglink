// 送达层（2026-12-24 jimmy：“用户有很多渠道，挑一个常识上对的去发；成功得到用户的回复才算送达，不能自己认为发送成功”）。
// 要主动说的话写一行 fretgone.outbox（status=waiting）；收信程序的 outboxClock 挑渠道发出去记 sent；
// 这个人（含 fretgone.binding 里绑定的键）在发出以后从任何渠道来过话才记 replied；等够了没动静就换一条没试过的；都试完记 failed；记了 failed 以后才回话的，还是改记 replied（回晚了也是回），看 30 天。
// 发的时候就出错的那一次，sent_at 记成空：没发出去的话，对方之后说什么都不算回它。
// 走哪条、等多久由 Luna 判断（2026-12-24 jimmy 口头同意用它和 ASK 那句话）；出任何岔子都退回代码默认 pick()。
// 第一版只有团队测试路径会往表里写行，邮件发 AgentMail 测试信箱和有凭证绑定的地址（见 available），短信整条关着。

import { spendDay } from './brain.mjs';
import { pathSteps } from './path-run.mjs';

export const MAX_SENDS = 3;
export const PICK_MODEL = 'openai/gpt-6-luna';
// 模型读的字只有这一句加下面的事实行。改它要先问 jimmy。
export const ASK = 'Pick the channel most likely to reach this person now, and how many minutes to wait for a reply before trying another. Answer as JSON: {channel, wait_minutes}.';
const GATEWAY = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const PICK_TIMEOUT = 8000;
const WAIT_RANGE = [5, 2880];
// 短信要等 jimmy 点头再开。开了以后也只发给先给我们发过短信的号码（见 available）。
const SMS_OPEN = false;
const TEST_MAILBOX = /@agentmail\.to$/;
const GIVE_UP_DAYS = 7;
const LATE_REPLY_DAYS = 30;
export const WAIT_MINUTES = { web: 10, email: 24 * 60, sms: 60 };
const SUBJECT = 'A follow-up from our last conversation';

export const channelOf = (key) => key.slice(0, key.indexOf(':'));
const addressOf = (key) => key.slice(key.indexOf(':') + 1);

/** 自动回复和退信不是“他回了话”。邮件的 body 是“主题\n\n正文”（intake.mjs collectEmail）。 */
export function isAutomatic(sender, body) {
  return /mailer-daemon|postmaster|no-?reply|do-?not-?reply/i.test(String(sender || ''))
    || /^\s*(?:re:\s*)?(?:auto(?:matic)?[ -]?(?:reply|response)|autoreply|out of (?:the )?office|undeliver(?:ed|able)|delivery (?:status notification|has failed)|mail delivery|returned mail|failure notice)/i.test(String(body || ''));
}

/** intake_message 里这个键发来的话是什么 sender。 */
const senderFits = (sql, key) => {
  const to = addressOf(key);
  if (channelOf(key) === 'web') return sql`channel = 'web_chat' and sender = ${`vid:${to}`}`;
  if (channelOf(key) === 'sms') return sql`channel in ('sms', 'voice') and sender = ${to}`;
  return sql`channel = 'email' and (lower(sender) = ${to} or lower(sender) like ${`%<${to}>%`})`;
};

/** 这个键最后一次来话的时间（after 之后的），没有就是 null。对话记录和总收件口都看：团队测试的网页话只进前者。 */
async function lastSaid(sql, key, after = new Date(0)) {
  const heard = await sql`select sender, body, created_at from fretgone.intake_message where ${senderFits(sql, key)} and created_at > ${after} order by created_at desc limit 10`;
  const [turn] = await sql`select created_at from fretgone.funnel_event where flow = 'plate' and step = ${key} and created_at > ${after} order by created_at desc limit 1`;
  const times = [...heard.filter((x) => !isAutomatic(x.sender, x.body)), ...(turn ? [turn] : [])].map((x) => new Date(x.created_at).getTime());
  return times.length ? new Date(Math.max(...times)) : null;
}

/** 这个人绑定过的别的键。只走一层。 */
async function boundTo(sql, key) {
  const rows = await sql`select a, b, proof, at from fretgone.binding where a = ${key} or b = ${key}`;
  return rows.map((r) => ({ key: r.a === key ? r.b : r.a, proof: r.proof, at: r.at }));
}

/** 这条渠道现在能不能用。 */
export async function available(sql, key) {
  const channel = channelOf(key);
  if (channel === 'web') return true;
  if (channel === 'email') {
    if (TEST_MAILBOX.test(addressOf(key))) return true;
    // 真用户的邮箱默认开（jimmy 2026-12-24 同意，线上按测试级别对待），只发给 binding 里有凭证的地址。设 FRETGONE_OUTBOX_LIVE=0 关。
    if (process.env.FRETGONE_OUTBOX_LIVE === '0') return false;
    const [bound] = await sql`select 1 from fretgone.binding where (a = ${key} or b = ${key}) and proof <> '' limit 1`;
    return !!bound;
  }
  if (channel !== 'sms' || !SMS_OPEN) return false;
  const [texted] = await sql`select 1 from fretgone.intake_message where channel = 'sms' and sender = ${addressOf(key)} limit 1`;
  return !!texted;
}

/** 代码默认：最近来过话的那条。模型用不上时走它。 */
export function pick(candidates) {
  return [...candidates].sort((a, b) => (b.lastSeen?.getTime() ?? 0) - (a.lastSeen?.getTime() ?? 0))[0].key;
}

const real = (d) => !!d && !Number.isNaN(new Date(d).getTime());

function ago(now, then) {
  const minutes = Math.max(1, Math.round((now - new Date(then)) / 60_000));
  const [n, unit] = minutes < 60 ? [minutes, 'minute'] : minutes < 24 * 60 ? [Math.round(minutes / 60), 'hour'] : [Math.round(minutes / 1440), 'day'];
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
}

/** 给模型看的事实行：只陈述，不写建议。 */
export function facts(candidates, row, now) {
  const lines = [];
  const seen = new Set();
  for (const c of [...candidates].sort((a, b) => (b.lastSeen?.getTime() ?? 0) - (a.lastSeen?.getTime() ?? 0))) {
    if (seen.has(c.channel)) continue;
    seen.add(c.channel);
    if (c.lastSeen) lines.push(`${c.channel}: last message ${ago(now, c.lastSeen)}`);
    else if (c.channel === 'email' && c.bound?.proof === 'case_mail') lines.push(`email: never wrote to us, address known from a letter they copied us on ${ago(now, c.bound.at)}`);
    else lines.push(`${c.channel}: never wrote to us`);
  }
  const sent = row.sent_at.flatMap((at, i) => (real(at) ? [`This note was already sent on ${channelOf(row.tried[i])} ${ago(now, at)}, no reply.`] : []));
  lines.push(...(sent.length ? sent : ['Nothing sent yet for this note.']));
  const text = String(row.body).split('\n').filter((l) => l.trim());
  if (/^\s*(?:Subject:|Dear )/m.test(row.body) || text.length >= 8) lines.push('The note is a letter draft to review.');
  else if (text.length <= 2 && row.body.length <= 300) lines.push('The note is one line.');
  return lines.join('\n');
}

/** 问一次 Luna。回 { key, wait }；哪里不对就回代码默认。 */
export async function askLuna(candidates, row, { sql, apiKey, now, request = fetch, timeout = PICK_TIMEOUT }) {
  const fallback = { key: pick(candidates) };
  if (!apiKey) return fallback;
  try {
    const res = await request(GATEWAY, {
      method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(timeout),
      body: JSON.stringify({ model: PICK_MODEL, messages: [{ role: 'user', content: `${ASK}\n\n${facts(candidates, row, now)}` }] }),
    });
    if (!res.ok) throw new Error(`gateway ${res.status}`);
    const got = await res.json();
    const usd = Number(got.usage?.cost ?? 0);
    if (usd) await sql`insert into fretgone.ai_spend (day, purpose, usd) values (${spendDay(now)}, 'outbox_pick', ${usd})`.catch(() => {});
    const said = JSON.parse(String(got.choices?.[0]?.message?.content || '').match(/\{[^{}]*\}/)?.[0] ?? '');
    const chosen = candidates.filter((c) => c.channel === String(said.channel).toLowerCase());
    if (!chosen.length) return fallback;
    const minutes = Number(said.wait_minutes);
    return { key: pick(chosen), ...(said.wait_minutes != null && Number.isFinite(minutes) ? { wait: Math.min(WAIT_RANGE[1], Math.max(WAIT_RANGE[0], Math.round(minutes))) } : {}) };
  } catch (e) {
    console.warn('outbox pick fell back:', e.message);
    return fallback;
  }
}

async function deliver({ sql, send, text }, key, row) {
  const channel = channelOf(key);
  // 网页：写一行事后更正那条现成通道，页面打开时接进原对话（lib/fretgone/brain/corrections.ts）。
  if (channel === 'web') return sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('correction', ${key}, 'waiting', ${row.body})`;
  if (channel === 'sms') return text(addressOf(key), row.body);
  const to = addressOf(key);
  // 修理公司是小区以外的人：对外不报 FretGone 名字。
  const [vendor] = await sql`select 1 from fretgone.emergency_plan where lower(array_to_string(vendors, ' ')) like ${`%${to}%`} limit 1`;
  return send(to, { subject: row.subject || SUBJECT, body: `${row.body}${vendor ? '' : await letterFor(sql, row)}\n\n${vendor ? 'Automated assistant' : 'FretGone AI assistant'}` });
}

/** 事件那一步的话说的是对话里那封信（“发之前附上照片”）：邮件里看不到对话，把信接在话后面，排法同 email-ai.mjs。
 * 信从那条待办里取（lib/fretgone/brain/due-step.ts）；话里已经带着信就不接。取不到照旧发。 */
async function letterFor(sql, row) {
  const rows = await sql`select detail from fretgone.funnel_event where flow = 'due_step' and step = ${row.person_key} order by id desc limit 8`.catch(() => []);
  for (const r of rows) {
    let got;
    try { got = JSON.parse(String(r.detail)); } catch { continue; }
    const letter = String(got.letter || '').trim();
    // 原信位置放的是“记录是关于什么的”那一行时（due-step.ts RECORD_ABOUT），没有信可接。
    if (got.words === row.body && letter && !letter.startsWith('Their photo record is about:')) return row.body.includes(letter.slice(0, 80)) ? '' : `\n\n----- Your letter -----\n\n${letter}`;
  }
  return '';
}

/** “走通的一串”里记发件这一步：哪条渠道、离写下这句话几分钟、结果（path-run.mjs，只追加到团队测试开过的行）。 */
const notePath = (sql, row, now, key, status) => pathSteps(sql, { conversation: row.person_key, ref: String(row.event || '').split(':')[1], outcome: status === 'sent' ? null : status },
  [{ t: 'outbox', channel: key ? channelOf(key) : '', status, minutes: Math.round((now - new Date(row.created_at)) / 60_000) }]);

/** 征集有结果那一步：发起人回邮件 YES 发出去的，浏览器和邮箱没绑（故意的：网页上谁都能填别人的邮箱），AI 写的下一封信原来到不了他邮箱。
 *  现在另记一条只走邮件的，单向寄给发起人那个地址；他回信照普通来信处理，不接进网页对话。只认他本人发出过的（owner-survey.mjs openSurvey）。 */
async function starterKey(sql, row) {
  // 照片记录添了照片那一步也一样（2026-12-27 线上走过：照片传上来了，话只写进网页对话，本人邮箱什么都没收到）：
  // 照片是从寄到他邮箱的私人链接传上来的，那个邮箱是他的。
  const record = /^photos_added:([a-f0-9]{10}):/.exec(row.event || '')?.[1];
  if (record) {
    const [p] = await sql`select lower(p.email) as email from fretgone.violation_person p join fretgone.violation_case c on c.ref = p.ref where p.ref = ${record} and p.role = 'owner' and p.active and c.data->>'evidenceFor' = 'record'`;
    return p?.email ? `email:${p.email}` : '';
  }
  const ref = /^survey_done:OS:([a-z0-9]{10})$/.exec(row.event || '')?.[1];
  if (!ref) return '';
  const [p] = await sql`select lower(p.email) as email from fretgone.owner_survey_person p join fretgone.owner_survey s on s.ref = p.ref where p.ref = ${ref} and p.starter and p.active and 'starter_sent' = any(s.marks)`;
  return p?.email ? `email:${p.email}` : '';
}

async function step(deps, row, now, choose) {
  const { sql } = deps;
  const starter = await starterKey(sql, row);
  const toStarter = starter !== '' && row.person_key === starter;
  // 一个事件对一个地址只记得下一条（outbox_once），所以每个到期步骤只寄一次。
  if (starter && !toStarter) await sql`insert into fretgone.outbox (person_key, body, event) values (${starter}, ${row.body}, ${row.event}) on conflict do nothing`;
  const bound = await boundTo(sql, row.person_key);
  const keys = [...new Set([row.person_key, ...bound.map((x) => x.key)])];
  // 空的那格，数据库驱动读回来是 Invalid Date，不是 null。
  const firstSent = row.sent_at.find(real);
  if (firstSent) {
    const said = (await Promise.all(keys.map((k) => lastSaid(sql, k, new Date(firstSent))))).filter(Boolean);
    if (said.length) {
      const at = new Date(Math.min(...said.map((d) => d.getTime())));
      await sql`update fretgone.outbox set status = 'replied', replied_at = ${at} where id = ${row.id} and status = ${row.status}`;
      await notePath(sql, row, at, row.tried.at(-1), 'replied');
      return 'replied';
    }
  }
  if (row.status === 'failed') return 'no late reply';
  if (row.status === 'sent') {
    // 上次发的时候定的等待时间；没有就按渠道的默认。
    const [set] = await sql`select detail from fretgone.funnel_event where flow = 'outbox_wait' and step = ${String(row.id)} order by created_at desc limit 1`;
    if (now - new Date(row.sent_at.at(-1)) < (Number(set?.detail) || WAIT_MINUTES[channelOf(row.tried.at(-1))]) * 60_000) return 'waiting for a reply';
  }
  const candidates = [];
  if (row.attempts < MAX_SENDS && now - new Date(row.created_at) < GIVE_UP_DAYS * 864e5) {
    // 发起人那条只走他的邮箱；别的条不再往那个邮箱发同一句话。
    const usable = toStarter ? async (key) => process.env.FRETGONE_OUTBOX_LIVE !== '0' || TEST_MAILBOX.test(addressOf(key)) : (key) => available(sql, key);
    for (const key of toStarter ? [starter] : keys.filter((k) => k !== starter)) if (!row.tried.includes(key) && await usable(key)) candidates.push({ key, channel: channelOf(key), lastSeen: await lastSaid(sql, key), bound: bound.find((x) => x.key === key) });
  }
  if (!candidates.length) {
    await sql`update fretgone.outbox set status = 'failed' where id = ${row.id} and status = ${row.status}`;
    await notePath(sql, row, now, row.tried.at(-1), 'failed');
    return 'failed';
  }
  const chosen = toStarter ? { key: starter } : await choose(candidates, row, { ...deps, now });
  const key = candidates.some((c) => c.key === chosen.key) ? chosen.key : pick(candidates);
  // 先记再发，重启或两个实例同时在跑都不会发两遍。
  const claimed = await sql`update fretgone.outbox set status = 'sent', attempts = attempts + 1, tried = array_append(tried, ${key}), sent_at = array_append(sent_at, ${now}::timestamptz)
    where id = ${row.id} and attempts = ${row.attempts} and status = ${row.status} returning id`;
  if (!claimed.length) return 'taken';
  // 每次发都记一笔（空的就是走默认），免得上一次的等待时间串到这一次。
  await sql`insert into fretgone.funnel_event (flow, step, detail) values ('outbox_wait', ${String(row.id)}, ${String(chosen.wait ?? '')})`;
  try {
    await deliver(deps, key, row);
  } catch (e) {
    console.error('outbox send failed:', row.id, channelOf(key), e.message);
    await sql`update fretgone.outbox set status = 'waiting', sent_at[array_length(sent_at, 1)] = null where id = ${row.id}`;
    return 'send failed';
  }
  await notePath(sql, row, now, key, 'sent');
  return 'sent';
}

let ran = 0;
/** @param {{ sql: any, send: (to: string, mail: { subject: string, body: string }) => Promise<unknown>, text: (to: string, words: string) => Promise<unknown>, apiKey?: string, request?: typeof fetch, timeout?: number, now?: Date, choose?: typeof askLuna }} deps */
export async function outboxClock({ now = new Date(), choose = askLuna, ...deps }) {
  if (now.getTime() - ran < 60_000) return [];
  ran = now.getTime();
  // 表还没建时静静跳过。
  const missing = (e) => { if (e.code === '42P01') return []; throw e; };
  const open = await deps.sql`select * from fretgone.outbox where status in ('waiting', 'sent') order by id limit 50`.catch(missing);
  // 单独查，记了 failed 的再多也不占还没办完的名额。
  const late = await deps.sql`select * from fretgone.outbox where status = 'failed' and created_at > ${new Date(now - LATE_REPLY_DAYS * 864e5)} order by id desc limit 50`.catch(missing);
  const rows = [...open, ...late];
  const done = [];
  for (const row of rows) done.push(await step(deps, row, now, choose).catch((e) => { console.error('outbox row failed:', row.id, e.message); return 'error'; }));
  return done;
}
