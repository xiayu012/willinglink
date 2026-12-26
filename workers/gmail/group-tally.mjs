// 大家一起（2026-12-17，jimmy：Zoom 是大家一起开会，我们是大家一起做具体的事）：发起的业主给邻居发邀请，抄送 contact@，
// 主题带 [FG-GA-xxxxxxxx]。邻居“回复全部”，我们按回复分 yes / no / 想要更多信息 / 其他，记下谁答了什么；
// 7 天后把统计和每个人的回答发给发起人（这些回复他本来就收到了，我们不对外展示给别人）。我们不给邻居回信，不替任何人发任何东西。
// 发起人回 DONE 随时关。每个邀请只发一次统计。
// 接回发起人的网页对话（2026-12-26）：他在网页上点的发信按钮记了是哪段对话（letter_ref，app/webmail-links.tsx），邀请信原文记在 funnel_event。
// 邻居回信走 escalation.mjs 的 replyStep；到期汇总记一条“收齐或到期”的待办，只给计票，不带邮箱和留言。认不出对话的照旧只发邮件。
import { addDays, fineToday, stripForward } from './fine-dispute.mjs';
import { matterLine } from './matter-link.mjs';
import { replyStep, tappedFrom } from './escalation.mjs';
import { isAutoReply, ownWords } from './reply-steps.mjs';

export const GROUP_COUNT_DAYS = 7;
const TAG = /\[FG-GA-([a-z0-9]{6,12})\]/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export const groupReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export { groupTag, newGroupRef } from './thread-tags.mjs';
import { groupTag } from './thread-tags.mjs';
const cleanSubject = (subject) => stripForward(String(subject || '')).replace(TAG, '').replace(/\s+/g, ' ').trim().slice(0, 140);

const stripQuoted = (body) => {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l, i) => i > 0 && /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*Forwarded message|^From:\s.+@/i.test(l));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim();
};
const firstLine = (body) => stripQuoted(body).split('\n').find((l) => l.trim())?.trim() || '';

/** 邻居的回答：看回复的第一行，不用模型。 */
export function classifyReply(body) {
  const line = firstLine(body).toLowerCase().replace(/^[\s>*"'“”]+/, '');
  if (!line) return 'other';
  if (/^(no\b|nope|not interested|i('| a)?m not|i am not|i do not|i don'?t|count me out|opt out|disagree|i oppose|i would not)/.test(line)) return 'no';
  if (/\b(more information|need more info|need more information|more details|i have (a )?question|questions?)\b/.test(line) || /^(info|maybe|not sure|i('| a)?m not sure)/.test(line)) return 'info';
  if (/^(yes|yeah|yep|yup|sure|ok\b|okay|count me in|i('| a)?m in|i am in|i agree|agree|sign me up|absolutely|definitely|support)/.test(line) || /\b(count me in|i'?m in|i would like to look into this|happy to share)\b/.test(line)) return 'yes';
  return 'other';
}

export function startedAck(ref, { due, invited }) {
  return {
    subject: `We will count the replies until ${due} ${groupTag(ref)}`,
    body: [
      `We saw your invitation${invited ? ` to ${invited} neighbor${invited === 1 ? '' : 's'}` : ''}.`,
      '',
      `We will keep the count of replies until ${due} and then email you the totals and each person's answer. We only count replies that copy contact@fretgone.com (Reply all), and the count goes to you alone. Replies that use Reply all are also visible to everyone on the thread. We never send anything to your neighbors or write to them for you.`,
      '',
      ...(matterLine(ref) ? [matterLine(ref), ''] : []),
      'If you want to stop earlier, reply to this email with the single word DONE.',
    ].join('\n'),
  };
}

export const doneAck = (ref) => ({ subject: `Closed ${groupTag(ref)}`, body: 'Closed. We will not count more replies for this invitation.' });

/** 联名邀请（主题带 co-sign）：回“yes”的人，把回复里除了 yes 之外的内容当作姓名和房号，列成可贴进联名信的签名栏。 */
export const signerOf = (r) => String(r.note || '').replace(/^(yes|yeah|yep|yup|sure|okay|ok|count me in|i'?m in|i am in|i agree|agree)[\s,.:;!-]*/i, '').replace(/[.\s]+$/, '').trim() || r.from_email;
const isCosign = (subject) => /co-?sign/i.test(String(subject || ''));

const LABEL = { yes: 'Yes', no: 'No', info: 'Wants more information', other: 'Replied' };

const countLines = (replies) => [['Yes', 'yes'], ['No', 'no'], ['Wants more information', 'info'], ['Replied without a clear answer', 'other']]
  .map(([label, a]) => `${label}: ${replies.filter((r) => r.answer === a).length}`);

/** 统计邮件：数字 + 每个人的回答 + 下一步。advice=false：下一步由原对话里的 AI 说，这里只给事实，免得两种说法。 */
export function summaryEmail(ref, { subject = '', replies = /** @type {{ from_email: string, answer: string, note: string }[]} */ ([]), advice = true }) {
  const count = (a) => replies.filter((r) => r.answer === a).length;
  const lines = replies.map((r) => `- ${r.from_email}: ${LABEL[r.answer] || 'Replied'}${r.note ? ` — ${String(r.note).replace(/\s+/g, ' ').slice(0, 120)}` : ''}`);
  return {
    subject: `Your neighbors' replies: ${count('yes')} yes ${groupTag(ref)}`,
    body: [
      `Here are the replies to your invitation${subject ? ` "${subject}"` : ''}.`,
      '',
      ...countLines(replies),
      '',
      ...(lines.length ? lines : ['No one has replied with a copy to us yet. If neighbors replied only to you, you may have their answers in your own inbox.']),
      '',
      ...(isCosign(subject) && count('yes') > 0
        ? ['For your joint letter, here are the owners who said yes. Check each name and unit, then paste them into the "Owners signing the joint letter" box of "Do it together with your neighbors" on fretgone.com, separated by semicolons:', replies.filter((r) => r.answer === 'yes').map(signerOf).join('; '), '']
        : []),
      ...(!advice ? [] : [count('yes') >= 2
        ? 'With several yes answers you can take the next step together: write to a lawyer as a group or send one joint letter to the board. Both drafts are in "Do it together with your neighbors" on fretgone.com.'
        : 'If you want more people on board, you can send the invitation again or talk to neighbors in person.']),
      ...(matterLine(ref) ? ['', matterLine(ref)] : []),
    ].join('\n'),
  };
}

/** 发起那封邀请的原文：叫 AI 接着走时要带上。 */
const letterOf = async (db, ref) => {
  const [r] = await db`select detail from fretgone.funnel_event where flow='group_tally' and step='letter' and ref=${ref} order by id limit 1`;
  return String(r?.detail || '');
};

/** 到期了：认得出发起人的网页对话，就记一条待办让 AI 在那里接着走。回 true 表示交过去了；出任何岔子都当没交，邮件照旧。 */
async function tellChat(db, ref, replies, step) {
  try {
    const tap = await tappedFrom(db, ref);
    const letter = tap ? await letterOf(db, ref) : '';
    if (!letter) return false;
    const [made] = await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${`web:${tap.vid}`}, 'waiting', ${JSON.stringify({ case: ref, letter, answers: countLines(replies).join('\n') })}) returning id::int as id`;
    // 不等它答完：收信程序别被一次长回答卡住。
    if (step) void Promise.resolve(step({ vid: tap.vid, id: made.id })).catch((e) => console.error('Group step not run:', ref, e.message));
    return true;
  } catch (e) {
    console.error('Group step not noted:', ref, e.message);
    return false;
  }
}

/** 带标签的邮件：发起人的邀请 → 记个案；发起人回 DONE → 关；邻居的回复 → 记一条回答。返回 true 表示归我们处理。 */
export async function handleGroupMail({ db, send, subject, body, sender, recipients = /** @type {string[]} */ ([]), mailbox = 'contact@fretgone.com', today = fineToday(), signed = false, step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const ref = groupReference(subject);
  if (!ref || !sender || sender === mailbox) return false;
  const [existing] = await db`select reference, organizer_email, stage, invited from fretgone.group_case where reference=${ref}`;
  if (existing) {
    if (sender === existing.organizer_email) {
      if (existing.stage !== 'closed' && /^done\b/i.test(firstLine(body))) {
        await db`update fretgone.group_case set stage='closed', updated_at=now() where reference=${ref}`;
        await send(sender, doneAck(ref)).catch((e) => console.error('Group close ack failed:', e.message));
      }
      return true;
    }
    if (existing.stage === 'closed') return true;
    const answer = classifyReply(body);
    const note = firstLine(body).slice(0, 200);
    await db`insert into fretgone.group_reply (reference, from_email, answer, note) values (${ref}, ${sender}, ${answer}, ${note})
      on conflict (reference, from_email) do update set answer = excluded.answer, note = excluded.note, received_at = now()`;
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('group_tally', 'reply', ${ref})`.catch(() => {});
    // 只接：邀请里写了的邻居本人、发信域名核验过、不是自动回复、回复全部（发起人自己也收到了这封）。
    const organizer = String(existing.organizer_email).toLowerCase();
    if (signed && !isAutoReply(body) && (existing.invited || []).includes(sender) && recipients.some((r) => String(r).toLowerCase() === organizer)) {
      const letter = await letterOf(db, ref);
      if (letter) await replyStep(db, { reference: ref, letter }, sender, ownWords(body).slice(0, 2000), step);
    }
    return true;
  }
  const invited = [...new Set(recipients.flatMap((r) => String(r).match(EMAIL) || []).map((x) => x.toLowerCase()).filter((x) => x !== sender && x !== mailbox))].slice(0, 30);
  if (stripQuoted(body).length < 40) return true;
  const due = addDays(today, GROUP_COUNT_DAYS);
  const created = await db`insert into fretgone.group_case (reference, organizer_email, subject, invited, stage, count_due)
    values (${ref}, ${sender}, ${cleanSubject(subject)}, ${db.array(invited)}::text[], 'open', ${due}) on conflict do nothing returning reference`;
  if (created.length) {
    await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('group_tally', 'letter', ${ref}, ${stripQuoted(body).slice(0, 4000)})`.catch(() => {});
    await send(sender, startedAck(ref, { due, invited: invited.length })).catch((e) => console.error('Group ack failed:', e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('group_tally', 'invitation_seen', ${ref})`.catch(() => {});
  }
  return true;
}

/** 到期的邀请：先改状态再发，绝不重复发。 */
export async function groupClock({ db, send, today = fineToday(), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const due = await db`update fretgone.group_case set stage='closed', updated_at=now()
    where stage='open' and count_due <= ${today}
    returning reference, organizer_email, subject`;
  for (const c of due) {
    const replies = await db`select from_email, answer, note from fretgone.group_reply where reference=${c.reference} order by received_at`;
    const handed = await tellChat(db, c.reference, replies, step);
    await send(c.organizer_email, summaryEmail(c.reference, { subject: c.subject, replies, advice: !handed })).catch((e) => console.error('Group summary failed:', c.reference, e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('group_tally', 'summary_sent', ${c.reference})`.catch(() => {});
  }
  return due.length;
}
