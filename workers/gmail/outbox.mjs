// 送达层（2026-12-24 jimmy：“用户有很多渠道，挑一个常识上对的去发；成功得到用户的回复才算送达，不能自己认为发送成功”）。
// 要主动说的话写一行 fretgone.outbox（status=waiting）；收信程序的 outboxClock 挑渠道发出去记 sent；
// 这个人（含 fretgone.binding 里绑定的键）在发出以后从任何渠道来过话才记 replied；等够了没动静就换一条没试过的；都试完记 failed；记了 failed 以后才回话的，还是改记 replied（回晚了也是回），看 30 天。
// 发的时候就出错的那一次，sent_at 记成空：没发出去的话，对方之后说什么都不算回它。
// 第一版只有团队测试路径会往表里写行，并且邮件只发 AgentMail 测试信箱，短信整条关着。

export const MAX_SENDS = 3;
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

/** 这个人的所有键：自己那个在前，后面是绑定的。只走一层。 */
async function keysOf(sql, key) {
  const rows = await sql`select a, b from fretgone.binding where a = ${key} or b = ${key}`;
  return [...new Set([key, ...rows.map((r) => (r.a === key ? r.b : r.a))])];
}

/** 这条渠道现在能不能用。 */
export async function available(sql, key) {
  const channel = channelOf(key);
  if (channel === 'web') return true;
  if (channel === 'email') return TEST_MAILBOX.test(addressOf(key));
  if (channel !== 'sms' || !SMS_OPEN) return false;
  const [texted] = await sql`select 1 from fretgone.intake_message where channel = 'sms' and sender = ${addressOf(key)} limit 1`;
  return !!texted;
}

/** 第一版的挑法：最近来过话的那条。以后换成模型判断只换这一个函数；返回值不在候选里会被忽略。 */
export function pick(candidates) {
  return [...candidates].sort((a, b) => (b.lastSeen?.getTime() ?? 0) - (a.lastSeen?.getTime() ?? 0))[0].key;
}

async function deliver({ sql, send, text }, key, row) {
  const channel = channelOf(key);
  // 网页：写一行事后更正那条现成通道，页面打开时接进原对话（lib/fretgone/brain/corrections.ts）。
  if (channel === 'web') return sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('correction', ${key}, 'waiting', ${row.body})`;
  if (channel === 'sms') return text(addressOf(key), row.body);
  const to = addressOf(key);
  // 修理公司是小区以外的人：对外不报 FretGone 名字。
  const [vendor] = await sql`select 1 from fretgone.emergency_plan where lower(array_to_string(vendors, ' ')) like ${`%${to}%`} limit 1`;
  return send(to, { subject: row.subject || SUBJECT, body: `${row.body}\n\n${vendor ? 'Automated assistant' : 'FretGone AI assistant'}` });
}

async function step(deps, row, now, choose) {
  const { sql } = deps;
  const keys = await keysOf(sql, row.person_key);
  // 空的那格，数据库驱动读回来是 Invalid Date，不是 null。
  const firstSent = row.sent_at.find((d) => d && !Number.isNaN(new Date(d).getTime()));
  if (firstSent) {
    const said = (await Promise.all(keys.map((k) => lastSaid(sql, k, new Date(firstSent))))).filter(Boolean);
    if (said.length) {
      await sql`update fretgone.outbox set status = 'replied', replied_at = ${new Date(Math.min(...said.map((d) => d.getTime())))} where id = ${row.id} and status = ${row.status}`;
      return 'replied';
    }
  }
  if (row.status === 'failed') return 'no late reply';
  if (row.status === 'sent' && now - new Date(row.sent_at.at(-1)) < WAIT_MINUTES[channelOf(row.tried.at(-1))] * 60_000) return 'waiting for a reply';
  const candidates = [];
  if (row.attempts < MAX_SENDS && now - new Date(row.created_at) < GIVE_UP_DAYS * 864e5) {
    for (const key of keys) if (!row.tried.includes(key) && await available(sql, key)) candidates.push({ key, channel: channelOf(key), lastSeen: await lastSaid(sql, key) });
  }
  if (!candidates.length) {
    await sql`update fretgone.outbox set status = 'failed' where id = ${row.id} and status = ${row.status}`;
    return 'failed';
  }
  const chosen = await choose(candidates, row);
  const key = candidates.some((c) => c.key === chosen) ? chosen : pick(candidates);
  // 先记再发，重启或两个实例同时在跑都不会发两遍。
  const claimed = await sql`update fretgone.outbox set status = 'sent', attempts = attempts + 1, tried = array_append(tried, ${key}), sent_at = array_append(sent_at, ${now}::timestamptz)
    where id = ${row.id} and attempts = ${row.attempts} and status = ${row.status} returning id`;
  if (!claimed.length) return 'taken';
  try {
    await deliver(deps, key, row);
  } catch (e) {
    console.error('outbox send failed:', row.id, channelOf(key), e.message);
    await sql`update fretgone.outbox set status = 'waiting', sent_at[array_length(sent_at, 1)] = null where id = ${row.id}`;
    return 'send failed';
  }
  return 'sent';
}

let ran = 0;
/** @param {{ sql: any, send: (to: string, mail: { subject: string, body: string }) => Promise<unknown>, text: (to: string, words: string) => Promise<unknown>, now?: Date, choose?: (c: { key: string, channel: string, lastSeen: Date | null }[], row: any) => string | Promise<string> }} deps */
export async function outboxClock({ now = new Date(), choose = pick, ...deps }) {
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
