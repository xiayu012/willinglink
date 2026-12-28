import { isChinese } from './talk-language.mjs';
// 提醒：交到网站 AI 手里的第一个办事的轮子（jimmy 2026-12-26：“AI 特别的聪明，我们摆放轮子给它用”）。
// 哪天提醒、提醒什么，由它定；代码只管记下，到那天写进发件表 fretgone.outbox，由送达层去说（只说给他本人，不惊动别人）。
// 借用 fretgone.funnel_event：flow='reminder'，step=这个人的键（web:… / email:…），ref 是 waiting / sent。
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MOST = 12;
const real = (d) => DAY.test(d) && new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) === d;

/** @param {any} sql @param {string} key @param {{ on?: unknown, about?: unknown }} ask @param {string} today */
export async function setReminder(sql, key, ask, today) {
  const on = String(ask.on ?? '').trim(), about = String(ask.about ?? '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (!DAY.test(on) || Number.isNaN(Date.parse(`${on}T12:00:00Z`)) || !real(on)) return { error: 'on must be a real date, YYYY-MM-DD' };
  if (on <= today) return { error: `on must be after today, ${today}` };
  if (Number(on.slice(0, 4)) - Number(today.slice(0, 4)) > 3) return { error: 'too far ahead' };
  if (!about) return { error: 'about is empty' };
  const mine = await sql`select id, detail from fretgone.funnel_event where flow = 'reminder' and step = ${key} and ref = 'waiting' order by id`;
  // 同一天只留一条，后说的算数：写信那一轮会再走一遍，也不会记两次。
  const same = mine.find((r) => JSON.parse(r.detail).on === on);
  const detail = JSON.stringify({ on, about });
  if (same) await sql`update fretgone.funnel_event set detail = ${detail} where id = ${same.id}`;
  else if (mine.length >= MOST) return { error: 'too many reminders already set' };
  else await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('reminder', ${key}, 'waiting', ${detail})`;
  const [mail] = key.startsWith('email:') ? [true] : await sql`select 1 from fretgone.binding where (a = ${key} or b = ${key}) and proof <> '' limit 1`;
  return { set: true, on, reaches_them: mail ? 'by email' : 'on this page, when they open it' };
}

export const reminderWords = ({ about }) => (isChinese(about) ? `今天的提醒：${about}` : `Your reminder for today: ${about}`);

/** 到了日子的，每条只说一次。 */
export async function reminderClock({ sql, today }) {
  const due = await sql`update fretgone.funnel_event set ref = 'sent' where flow = 'reminder' and ref = 'waiting' and case when flow = 'reminder' then detail::jsonb->>'on' end <= ${today} returning id, step, detail`;
  for (const r of due) await sql`insert into fretgone.outbox (person_key, body, event) values (${r.step}, ${reminderWords(JSON.parse(r.detail))}, ${`reminder:${r.id}`}) on conflict do nothing`;
  return due.length;
}
