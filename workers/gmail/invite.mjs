// 把人请进来：交到网站 AI 手里的办事的轮子（jimmy 2026-12-26 批准）。请谁、请他做什么由 AI 定；这里管能不能发、发什么、回信怎么接。
// 从头走了一遍会费涨四成的事：邻居也想参加，AI 只会递一封联名信让业主自己去约，邻居看不到经过，也参加不进来。
// 规矩：
// 1) 本人点头才发：代码把发给谁、说什么、对方会看到什么原样写给他，他单独回一句 yes / 好 才算。AI 说他同意了不算。
// 2) 邮箱必须是他自己说过的，AI 不许编。
// 3) 这件事得已经有一封从他自己邮箱寄出去的信（escalation_case）：发件人核验过，免得有人借我们给陌生人发信；对方也才有经过可看。
// 4) 给对方看的只有这件事的来往邮件（事项页，本来就是这条线上的人都看得到的那些），业主跟 AI 的聊天不给看。
// 5) 对方的回信只转给业主和 AI，不进那条线，董事会看不到。他说不参加，就不再写给他。
// 借用 fretgone.funnel_event：flow='invite'，step=业主的键，ref 是 asked / sent / dropped；detail 是 {id, case, name, email, ask, from, line, said:[], out}。
import { createHash, randomBytes } from 'node:crypto';
import { matterUrl } from './matter-link.mjs';

const line = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
const TAG = /\[FG-IN-([a-z0-9]{10})\]/i;
const PER_DAY = 10, UNANSWERED = 3, MOST_REPLIES = 8;
const zh = (x) => /[\u4e00-\u9fff]/.test(x);
export const inviteReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;

const rowsOf = async (sql, key) => (await sql`select id, ref, detail, created_at from fretgone.funnel_event where flow = 'invite' and step = ${key} order by id desc limit 60`).map((r) => ({ ...JSON.parse(r.detail), row: r.id, ref: r.ref, at: new Date(r.created_at) }));

/** 业主最近一件已经寄出去的事。 */
async function caseOf(sql, key) {
  if (!key.startsWith('web:')) return undefined;
  const [c] = await sql`select c.reference, c.subject, c.owner_email, c.recipients from fretgone.escalation_case c join fretgone.funnel_event e on e.flow = 'letter_ref' and e.ref = c.reference where e.vid = ${key.slice(4)} order by c.created_at desc limit 1`;
  return c;
}

/** AI 交来一个人：查清能不能请，记成“等他点头”，把要给他看的那句话交回去。 */
export async function askInvite(sql, key, ask, said) {
  const x = { name: line(ask.name, 80), email: line(ask.email, 254).toLowerCase(), ask: line(ask.ask, 600), from: line(ask.their_name, 80) };
  const missing = [!x.name && 'name', !x.email && 'email', !x.ask && 'ask', !x.from && 'their_name'].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  if (!(String(said).match(MAIL) ?? []).some((m) => m.toLowerCase() === x.email)) return { sent: false, error: 'they never gave this address' };
  const c = await caseOf(sql, key);
  if (!c) return { sent: false, error: 'there is nothing to show yet: the matter starts once their letter has gone out from their own email' };
  if (x.email === String(c.owner_email).toLowerCase()) return { sent: false, error: 'that is their own address' };
  if ((c.recipients ?? []).some((r) => String(r).toLowerCase() === x.email)) return { sent: false, error: 'that person is already on this thread' };
  const had = await rowsOf(sql, key), same = had.filter((r) => r.email === x.email && r.case === c.reference);
  if (same.some((r) => r.out)) return { sent: false, error: 'that person asked not to be part of this' };
  if (same.filter((r) => r.ref === 'sent' && !(r.said ?? []).length).length >= UNANSWERED) return { sent: false, error: 'that person has not answered the last messages yet' };
  if (had.filter((r) => r.ref === 'sent' && Date.now() - r.at < 864e5).length >= PER_DAY) return { sent: false, error: 'too many invitations today' };
  for (const r of same.filter((y) => y.ref === 'asked')) await sql`update fretgone.funnel_event set ref = 'dropped' where id = ${r.row}`;
  const row = { id: randomBytes(5).toString('hex'), case: c.reference, about: line(c.subject, 160).replace(/\s*\[FG-[^\]]*\]/g, ''), owner: c.owner_email, ...x, said: [] };
  row.line = inviteLine(row, zh(said));
  await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('invite', ${key}, 'asked', ${JSON.stringify(row)})`;
  return { sent: false, waiting_for: 'their yes', shown_to_them: row.line };
}

/** 代码写给业主看的：发给谁、说什么、对方会看到什么。 */
export const inviteLine = (x, chinese = false) => chinese
  ? `要我们替您写信请 ${x.name}（${x.email}）吗？信里请对方：“${x.ask}”。对方会看到这件事的来往邮件，看不到您和我们的聊天。同意就单独回一个“好”。`
  : `Should we write to ${x.name} (${x.email}) for you? We will ask: “${x.ask}” They will see the emails sent on this matter, but not your chat with us. Reply YES and we send it.`;

export const saysYes = (text) => /^\s*(?:yes|yes,? (?:please|send(?: it)?|go ahead)|go ahead|send it|ok(?:ay)?|好的?|好，?(?:发|写)吧|发吧|同意|可以|是的?)[\s.!。！]*$/i.test(String(text ?? ''));

/** 他点了头：只认上一句里我们正好问着的那几个人。回真正要发的。 */
export async function approveInvites(sql, key, lastSaid) {
  const out = [];
  for (const r of (await rowsOf(sql, key)).filter((x) => x.ref === 'asked' && String(lastSaid).includes(x.line)).reverse()) {
    const [mine] = await sql`update fretgone.funnel_event set ref = 'sent' where id = ${r.row} and ref = 'asked' returning id`;
    if (mine) out.push(r);
  }
  return out;
}
export const undoInvite = (sql, id) => sql`update fretgone.funnel_event set ref = 'asked' where flow = 'invite' and id = ${id} and ref = 'sent'`;

export function inviteMail(x) {
  const url = matterUrl(x.case);
  return {
    subject: `${x.from} asks for your help: ${x.about} [FG-IN-${x.id}]`,
    body: [
      `Hello ${x.name},`, '',
      `${x.from} (${x.owner}) asked us to write to you about “${x.about}”.`, '',
      `What ${x.from} asks: ${x.ask}`, '',
      ...(url ? ['You can read the emails sent so far here:', url, ''] : []),
      `To answer, reply to this email in your own words. Your answer goes to ${x.from} and to our AI assistant, which helps ${x.from} with the next step. It is not sent to the board.`, '',
      'If you do not want to be part of this, reply NO and we will not write to you about it again.', '',
      `FretGone, for ${x.from}`,
    ].join('\n'),
  };
}

export const sentLine = (names, chinese = false) => chinese
  ? `已经写信给 ${names.join('、')}。对方一回信，我就告诉您，接着往下办。`
  : `Sent to ${names.join(' and ')}. When they answer, I will tell you and take the next step.`;

const saysNo = (text) => /^\s*(?:no|no,? thanks?|no thank you|not interested|remove me|unsubscribe|stop|不参加|不用了?|不)[\s.!。！]*$/i.test(String(text ?? '').split('\n').find((l) => l.trim()) ?? '');

/** 被请的人回信：只认本人、发信域名核验过、不是自动回复的。记下，叫 AI 在业主那段对话里接着走。 */
export async function handleInviteMail({ db, send, subject, text, sender, signed = false, auto = false, step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const id = inviteReference(subject), words = String(text ?? '').trim().slice(0, 2000);
  if (!id || !words || auto || !signed) return false;
  const [r] = await db`select id, step as key, detail from fretgone.funnel_event where flow = 'invite' and ref = 'sent' and strpos(detail, ${`"id":"${id}"`}) > 0 limit 1`;
  const x = r ? JSON.parse(r.detail) : null;
  if (!x || x.email !== String(sender).toLowerCase() || x.out) return false;
  const mark = createHash('sha256').update(words.replace(/\s+/g, ' ')).digest('hex').slice(0, 16);
  if (x.said.includes(mark) || x.said.length >= MOST_REPLIES) return false;
  const out = saysNo(words);
  await db`update fretgone.funnel_event set detail = ${JSON.stringify({ ...x, said: [...x.said, mark], ...(out ? { out: true } : {}) })} where id = ${r.id}`;
  await send(x.email, out
    ? { subject: `You are not part of this [FG-IN-${id}]`, body: `Understood. We told ${x.from}, and we will not write to you about this again.\n\nFretGone, for ${x.from}` }
    : { subject: `Passed on to ${x.from} [FG-IN-${id}]`, body: `Thank you. Your answer is with ${x.from} now. If you want to add something, reply to this email.\n\nFretGone, for ${x.from}` }).catch((e) => console.error('Invite ack failed:', e.message));
  if (!r.key.startsWith('web:')) return true;
  const [made] = await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${r.key}, 'waiting', ${JSON.stringify({ case: `invite:${id}`, letter: inviteMail(x).body, reply: `${x.name} (${x.email}) wrote:\n${words}` })}) returning id::int as id`;
  step?.({ vid: r.key.slice(4), id: made.id });
  return true;
}
