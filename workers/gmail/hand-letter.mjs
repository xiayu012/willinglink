// 第二只手 send_letter 的收信这一头（网站那一头在 lib/fretgone/brain/hands/send-letter.ts）。
// 寄法：他从自己邮箱回一个 YES（发信域名核验过），信才从我们的邮箱寄到他打过的地址，署他的名字、抄送他。
// 一个 YES 只寄那一封。寄出后立成一个普通的催办个案（escalation_case），对方回信、到期接回对话都走现成那一路（escalation.mjs）。
// 借用 fretgone.funnel_event：flow='hand_letter'，ref 是草稿号，step 是 draft / sending / sent / dropped，detail 是那封草稿；
// flow='hand_letter_case'，ref 是案号，detail 是寄信人邮箱（回信的通用 AI 靠它认出“这是我们代寄的信，别去回收信人”）。
import { createHash, randomBytes } from 'node:crypto';
import { bindCaseMail } from './binding.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { readGoAhead } from './owner-survey-reply.mjs';
import { isAutoReply, ownWords } from './reply-steps.mjs';
import { escalationTag, newEscalationRef, newOutsideRef, replyBy } from './thread-tags.mjs';

export const DRAFT_DAYS = 7;
const MOST_FORWARDS = 8;
const TAG = /\[FG-SL-([a-z0-9]{10})\]/i;
export const handLetterReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const handLetterTag = (ref) => `[FG-SL-${ref}]`;
export const newHandRef = () => randomBytes(5).toString('hex');
const longDate = (ymd) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** 给本人的确认信：要寄的东西全写上，他知道回 YES 是在答应什么。above 是跟进那一步 AI 说的话，放在信上面。 */
export const confirmMail = (ref, d, above = '') => ({
  subject: `${above ? 'Your next letter is ready: read it, then reply YES' : 'Read your letter, then send it'} ${handLetterTag(ref)}`,
  body: [
    `Hello ${d.name},`, '',
    ...(above ? [above, ''] : []),
    `${above ? 'The next letter' : 'Your letter'} is ready. Nothing has been sent yet.`, '',
    `To: ${d.to.join(', ')}`,
    `Copy to you: ${d.email}`,
    `Subject: ${d.subject}`, '',
    '----- the letter -----', d.letter, '----- end -----', '',
    'To send it, reply to this email with the single word YES. To drop it, reply STOP. To change anything, say so in the chat where you wrote it, and you get a new email like this one.', '',
    ...(above ? ['If the whole matter is settled, reply DONE and we close it.', ''] : []),
    'It goes out from contact@fretgone.com with your name on it, and you are copied. Their answer comes to you, and also shows in that chat. One YES sends this one letter only.', '',
    `This email is good for ${DRAFT_DAYS} days. If you did not ask for this, ignore it and nothing is sent.`,
  ].join('\n'),
});

// 发件人名字只收安全字符（gmail-send.mjs）；中文名等收不了时用不报牌子的那个（jimmy 2026-12-10：对小区以外的人不报）。
const fromName = (name) => (/^[A-Za-z0-9 .,'&()-]{2,45}$/.test(name) ? `Assistant for ${name}` : 'Automated assistant');

/** 寄给对方的那一封。 */
export const outgoingMail = (caseRef, d) => ({
  subject: `${d.subject} ${escalationTag(caseRef)}`,
  body: [d.letter, '', '--', `Sent by an automated assistant for ${d.name} (${d.email}), at their request. They are copied. To answer them, reply to all.`].join('\n'),
  senderName: fromName(d.name),
  cc: [d.email],
});

const draftOf = async (db, ref) => {
  const [r] = await db`select id, step, detail, created_at from fretgone.funnel_event where flow = 'hand_letter' and ref = ${ref} order by id desc limit 1`;
  return r ? { ...JSON.parse(r.detail), row: r.id, step: r.step, at: new Date(r.created_at) } : null;
};

/**
 * 带 [FG-SL] 的来信：只认寄信人本人。回 true 表示这封归它了。
 * db 要用不在事务里的那个连接：认领（draft → sending）当场提交，收信事务即使回滚重来也不会把信寄第二遍。
 */
export async function handleHandLetterMail({ db, send, subject, body, sender, signed = false, auto = false, mailbox = 'contact@fretgone.com', today = fineToday(), now = new Date() }) {
  const ref = handLetterReference(subject);
  if (!ref || !sender || sender === mailbox) return false;
  const d = await draftOf(db, ref);
  if (!d || sender !== d.email || auto || isAutoReply(body)) return true;
  const say = (title, lines) => send(sender, { subject: `${title} ${handLetterTag(ref)}`, body: lines.join('\n') }).catch((e) => console.error('Hand letter note failed:', e.message));
  if (!signed) { await say('Your letter has not gone out', ['We could not confirm that this email came from you, so nothing has been sent. Please send YES again from the address we wrote to.']); return true; }
  // 跟进的那一封：案子已经有了。他说 DONE 就结案。
  const [kase] = d.case ? await db`select stage from fretgone.escalation_case where reference = ${d.case} and owner_email = ${d.email}` : [];
  if (kase && /^\s*done\b/i.test(ownWords(body))) {
    await db`update fretgone.escalation_case set stage = 'closed', updated_at = now() where reference = ${d.case}`;
    await db`update fretgone.funnel_event set step = 'dropped' where id = ${d.row} and step = 'draft'`;
    await say('Closed', ['Closed. Nothing was sent, and we will not send anything else about this matter.']);
    return true;
  }
  const go = readGoAhead(body);
  if (go === 'stop') {
    const [off] = await db`update fretgone.funnel_event set step = 'dropped' where id = ${d.row} and step = 'draft' returning id`;
    if (off) await say('Letter dropped', ['Done. The letter is dropped and nothing was sent.']);
    return true;
  }
  if (go !== 'send') {
    if (d.step === 'draft') await say('Your letter has not gone out', ['To send it, reply with the single word YES. To drop it, reply STOP. To change the words, say so in the chat where you wrote it.']);
    return true;
  }
  if (now.getTime() - d.at.getTime() > DRAFT_DAYS * 864e5) { await say('That letter has expired', [`It was more than ${DRAFT_DAYS} days old, so it was not sent. Ask again in the chat and we will write it fresh.`]); return true; }
  const [mine] = await db`update fretgone.funnel_event set step = 'sending' where id = ${d.row} and step = 'draft' returning id`;
  if (!mine) {
    await say(d.step === 'dropped' ? 'That letter was dropped' : 'Already sent', [d.step === 'dropped' ? 'It was dropped or replaced by a newer one, so it was not sent.' : 'That letter has already gone out. One YES sends it once.']);
    return true;
  }
  if (d.case && (!kase || kase.stage === 'closed')) {
    await db`update fretgone.funnel_event set step = 'dropped' where id = ${d.row}`;
    await say('Not sent', ['You told us that matter is settled, so this letter was not sent. If it is open again, say so in the chat where you wrote it.']);
    return true;
  }
  const caseRef = d.case || (d.outside ? newOutsideRef() : newEscalationRef());
  const due = replyBy(d.letter, today) || addDays(today, 14);
  // 新案子：案子、对话、记号先写好再寄，对方回得再快也认得出。跟进的信用原来那个案子，寄出以后才换成新信。
  if (!d.case) {
    await db`insert into fretgone.escalation_case (reference, owner_email, recipients, subject, letter, stage, sent_on, follow_due)
      values (${caseRef}, ${d.email}, ${db.array(d.to)}::text[], ${d.subject}, ${d.letter}, 'waiting', ${today}, ${due})`;
    await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('hand_letter_case', 'open', ${caseRef}, ${d.email})`;
    if (d.key.startsWith('web:')) {
      await db`insert into fretgone.funnel_event (flow, step, ref, vid) values ('letter_ref', 'tap', ${caseRef}, ${d.key.slice(4)})`;
      await bindCaseMail(db, caseRef, d.email);
    }
  }
  const [first, ...rest] = d.to;
  const mail = outgoingMail(caseRef, d);
  let unsure = false;
  try {
    await send(first, { ...mail, alsoTo: rest });
  } catch (e) {
    unsure = e?.outcome !== 'rejected';
    console.error('Hand letter not sent:', ref, e.message);
    if (!unsure) {
      // 明确没寄出去的才撤案、放回去；结果不明的可能已经到了，不重寄。
      if (!d.case) await db`delete from fretgone.escalation_case where reference = ${caseRef}`;
      await db`update fretgone.funnel_event set step = 'draft' where id = ${d.row}`;
      await say('Your letter did not go out', ['The send failed, so nothing went out. Reply YES again to retry.']);
      return true;
    }
  }
  await db`update fretgone.funnel_event set step = 'sent', detail = ${JSON.stringify({ key: d.key, name: d.name, email: d.email, to: d.to, subject: d.subject, letter: d.letter, outside: d.outside, case: caseRef, ...(d.cid ? { cid: d.cid } : {}) })} where id = ${d.row}`;
  if (d.case) await db`update fretgone.escalation_case set subject = ${d.subject}, letter = ${d.letter}, stage = 'waiting', sent_on = ${today}, follow_due = ${due}, updated_at = now() where reference = ${caseRef}`;
  await send(sender, {
    subject: `${unsure ? 'Check that your letter went out' : 'Your letter is on its way'} ${escalationTag(caseRef)}`,
    body: [
      unsure ? `We are not sure the letter to ${d.to.join(', ')} went out. If your copy does not arrive within an hour, write to them yourself.` : `We sent your letter to ${d.to.join(', ')}. Your copy is in your inbox.`, '',
      `If they answer, you get their words. If nothing is settled by ${longDate(due)}, we email you the next letter. Once it is settled, reply to this email with the single word DONE.`,
    ].join('\n'),
  }).catch((e) => console.error('Hand letter ack failed:', e.message));
  return true;
}

/** 这个案子是我们代寄的吗？是就回寄信人的邮箱。 */
export async function handLetterOwner(db, caseRef) {
  const [r] = await db`select detail from fretgone.funnel_event where flow = 'hand_letter_case' and step = 'open' and ref = ${caseRef} limit 1`;
  return r ? String(r.detail) : '';
}

/**
 * 我们代寄的信，对方常常只回给寄件邮箱（我们），寄信人看不到原话：转给他。
 * 回 true 表示他已经拿到原话了，催办那一路不用再发“有人回信了”那封固定的。
 */
export async function forwardHandReply({ db, send, caseRef, body, sender, recipients = /** @type {string[]} */ ([]), auto = false, mailbox = 'contact@fretgone.com' }) {
  if (!caseRef || !sender || sender === mailbox || auto || isAutoReply(body) || /^(mailer-daemon|postmaster)@/i.test(sender)) return false;
  const owner = await handLetterOwner(db, caseRef);
  if (!owner || sender === owner) return false;
  // 回复全部已经带上他了。
  if (recipients.map((r) => String(r).toLowerCase()).includes(owner)) return true;
  const words = ownWords(body).slice(0, 4000);
  if (!words) return false;
  const mark = `${sender}|${createHash('sha256').update(words.replace(/\s+/g, ' ')).digest('hex').slice(0, 16)}`;
  const had = (await db`select detail from fretgone.funnel_event where flow = 'hand_letter_case' and step = 'forwarded' and ref = ${caseRef}`).map((r) => String(r.detail));
  if (had.includes(mark)) return true;
  if (had.filter((x) => x.startsWith(`${sender}|`)).length >= MOST_FORWARDS) return false;
  await send(owner, {
    subject: `${sender} answered your letter ${escalationTag(caseRef)}`,
    body: [`${sender} wrote:`, '', words, '', `To answer, write to ${sender}. If this settles it, reply to this email with the single word DONE.`].join('\n'),
  });
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('hand_letter_case', 'forwarded', ${caseRef}, ${mark})`;
  return true;
}
