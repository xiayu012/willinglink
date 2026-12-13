// 邮件渠道上的 AI（2026-12-13 jimmy："在那个对话的渠道上安装上 AI 就好了，不用按一个个功能看"）。
// 固定代码照常发它的模板；这里独立看每一封来信，读得到双方往来（包括刚发的模板），决定要不要再补一句。
// 往来记录就是 Gmail 本身，功能代码一行不用改。
import { converse } from './brain.mjs';
import { factsFor, profileLink } from './memory.mjs';

const WAIT_SECONDS = 90; // 让固定流程先发完，像 HR：系统邮件先到，人再跟一句。
const DAILY_PER_PERSON = 6; // 也防两个机器人对聊
const NOT_A_PERSON = /no-?reply|do-?not-?reply|mailer-daemon|postmaster|notifications?@|@fretgone\.com$/i;

const addressOf = (s) => (String(s || '').match(/[^\s<>,;"]+@[^\s<>,;"]+/) || [''])[0].toLowerCase();
const headersOf = (msg) => new Map((msg.payload?.headers || []).map(x => [x.name.toLowerCase(), x.value]));

/** 这个人最近和我们的往来，从旧到新。 */
async function historyWith(email, currentId, { api, bodyOf }) {
  const q = encodeURIComponent(`{from:${email} to:${email}} newer_than:14d`);
  const list = (await api(`/messages?q=${q}&maxResults=10`)).messages || [];
  const out = [];
  for (const { id } of list) {
    if (id === currentId) continue;
    const msg = await api(`/messages/${encodeURIComponent(id)}?format=full`).catch(() => null);
    if (!msg || (msg.labelIds || []).includes('DRAFT')) continue;
    const who = (msg.labelIds || []).includes('SENT') ? 'We sent' : 'They wrote';
    const body = String(await bodyOf(msg.payload, id)).split(/\n\s*On .{5,80}wrote:|\n>/)[0].trim().slice(0, 600);
    out.push({ at: Number(msg.internalDate || 0), line: `${who} (${headersOf(msg).get('subject') || 'no subject'}):\n${body}` });
  }
  return out.sort((a, b) => a.at - b.at).map(x => x.line).join('\n---\n').slice(-6000);
}

async function answerOne(row, deps) {
  const { sql, api, bodyOf, send, apiKey, mailbox, request } = deps;
  const msg = await api(`/messages/${encodeURIComponent(row.source_ref)}?format=full`);
  const h = headersOf(msg);
  const email = addressOf(h.get('from'));
  if (!email || email === mailbox.toLowerCase() || NOT_A_PERSON.test(email) || (msg.labelIds || []).includes('SENT')) return 'not a person';
  if ((h.get('auto-submitted') || 'no') !== 'no' || h.has('list-id') || /bulk|list|junk/i.test(h.get('precedence') || '')) return 'automated';
  if (!String(h.get('to') || '').toLowerCase().includes(mailbox.toLowerCase())) return 'not addressed to us';
  const [{ n }] = await sql`select count(*)::int as n from fretgone.funnel_event where flow = 'ai_email' and ref = ${email} and created_at > now() - interval '1 day'`;
  if (n >= DAILY_PER_PERSON) return 'daily limit';
  // 修理公司是小区以外的人：对外不报 FretGone 名字。
  const [vendor] = await sql`select 1 from fretgone.emergency_plan where lower(array_to_string(vendors, ' ')) like ${'%' + email + '%'} limit 1`;
  const { reply } = await converse({
    sql, apiKey, request, channel: 'email', outsider: !!vendor,
    message: `${h.get('subject') || ''}\n\n${await bodyOf(msg.payload, row.source_ref)}`,
    history: await historyWith(email, row.source_ref, deps),
    context: vendor ? 'They are a repair company an HOA board uses, outside the association.'
      : [await factsFor(sql, email), await profileLink(sql, email).then(l => l && `Their page, with their state already chosen: ${l}`)].filter(Boolean).join('\n'),
  });
  if (!reply) return 'nothing to add';
  await sql`insert into fretgone.funnel_event (flow, step, ref) values ('ai_email', 'replied', ${email})`;
  await send(email, { subject: `Re: ${String(h.get('subject') || 'your message').replace(/^re:\s*/i, '')}`, body: `${reply}\n\n${vendor ? 'Automated assistant' : 'FretGone AI assistant'}` });
  return 'replied';
}

export async function emailAiClock(deps) {
  const { sql, apiKey } = deps;
  if (!apiKey) return;
  const rows = await sql`update fretgone.intake_message set ai_checked_at = now()
    where id in (select id from fretgone.intake_message where channel = 'email' and ai_checked_at is null
      and created_at > now() - interval '1 day' and created_at < now() - ${WAIT_SECONDS} * interval '1 second' order by created_at limit 5)
    returning id, sender, source_ref, created_at`;
  // 同一个人连发几封：只看最新那封（之前的都在往来记录里）。
  const latest = new Map();
  for (const r of rows.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))) latest.set(addressOf(r.sender), r);
  for (const r of latest.values()) {
    try {
      console.log('email ai:', await answerOne(r, deps));
    } catch (e) {
      console.error('email ai failed:', r.id, e.message);
    }
  }
}
