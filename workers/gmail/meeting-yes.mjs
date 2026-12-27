// 开董事会那只手的收信这一头（网站那一头在 lib/fretgone/brain/hands/call-board-meeting.ts）。和寄信那只手一样：
// 发起人从自己邮箱回一个 YES（发信域名核验过）就算确认，确认信里的链接照样能用；回 STOP 就撤掉或取消这场会。
// 取消记成 status='failed'：到点发投票信、让电话主持人拨号都只认 'scheduled'，取消以后不会有任何人接到电话。
// YES 不在这里发通知：给这场会记一把一次性的钥匙（funnel_event flow='meeting_yes'），调网页那个确认接口。
import { createHash, randomBytes } from 'node:crypto';
import { readGoAhead } from './owner-survey-reply.mjs';
import { isAutoReply } from './reply-steps.mjs';

const TAG = /\[FG-MY-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]/i;
export const meetingYesReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;

/**
 * 带 [FG-MY] 的来信：只认发起人本人。db 要用不在事务里的连接。
 * confirm(id, key) 调网页确认接口，成了回 true。
 */
export async function handleMeetingYesMail({ db, send, confirm, subject, body, sender, signed = false, auto = false, mailbox = 'contact@fretgone.com', now = new Date() }) {
  const id = meetingYesReference(subject);
  if (!id || !sender || sender === mailbox) return false;
  const [m] = await db`select initiator_email, status, meeting_at from fretgone.board_meeting where id = ${id}`;
  if (!m || sender !== m.initiator_email || auto || isAutoReply(body)) return true;
  const say = (title, lines) => send(sender, { subject: `Your HOA board meeting: ${title} [FG-MY-${id}]`, body: lines.join('\n') }).catch((e) => console.error('Meeting note failed:', e.message));
  if (!signed) { await say('nothing changed', ['We could not confirm that this email came from you. Please reply again from the address we wrote to.']); return true; }
  const go = readGoAhead(body);
  if (go === 'stop') {
    if (m.status === 'failed') { await say('already cancelled', ['It is already cancelled. Nothing else goes out.']); return true; }
    if (new Date(m.meeting_at) <= now) { await say('already started', ['The meeting time has passed, so there is nothing left to cancel.']); return true; }
    const [off] = await db`update fretgone.board_meeting set status = 'failed' where id = ${id} and status in ('pending', 'sending', 'scheduled') returning id`;
    if (!off) return true;
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('board_meeting', 'cancelled', ${id})`;
    // 董事只有在发起人确认过以后才收到过通知，这时才需要告诉他们。
    const told = m.status === 'pending' ? [] : await db`select email from fretgone.board_meeting_member where meeting_id = ${id} and email <> ${sender}`;
    for (const x of told) {
      await send(x.email, { subject: 'Board meeting cancelled', body: `${sender} cancelled the board meeting about the association's bank account. There is nothing to join and nothing to vote on.` })
        .catch((e) => console.error('Meeting cancel notice failed:', e.message));
    }
    await say('cancelled', [told.length ? 'Cancelled. We told the other directors. No one will be called.' : 'Cancelled. No director was contacted and no one will be called.']);
    return true;
  }
  if (go !== 'send') {
    if (m.status === 'pending') await say('not confirmed yet', ['To confirm it, reply with the single word YES. To drop it, reply STOP.']);
    return true;
  }
  if (m.status === 'failed') { await say('cancelled, nothing sent', ['This meeting was cancelled. Ask again in the chat to set up a new one.']); return true; }
  if (m.status !== 'pending') { await say('already confirmed', ['It is already confirmed. One YES sends the notice once.']); return true; }
  const key = randomBytes(32).toString('base64url');
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('meeting_yes', 'key', ${id}, ${createHash('sha256').update(key).digest('hex')})`;
  // 成了不另发回执：会议通知本来就寄给他一份。
  if (!(await confirm(id, key))) await say('notice not sent', ['We could not send the meeting notice just now. Please reply YES again in a few minutes.']);
  return true;
}
