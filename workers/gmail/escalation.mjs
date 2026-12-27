// 升级接力（2026-12-17，jimmy 同意）：业主发出第一封信后，对方 14 天没回，我们提醒业主，并替他起草好第二封。
// 来历：重判 5,696 个“要问法律”的帖子，722 个的卡点是“前面的请求被无视或拒绝，不知道下一步”，只有罚款和账单有自动跟进。
// 做法照罚款直发那条（fine-dispute 的 direct）：业主的信抄送 contact@，主题带 [FG-ES-xxxxxx]；
// 我们记下“谁、发给谁、信的原文、14 天后”，到期给业主发一封提醒，里面是写好的第二封（引用第一封原文、期限缩到 7 天、
// 写明不回就请求排进下次公开董事会议议程并抄送每位董事），带“用邮箱发出”的链接。
// 业主回一个 DONE 就停。每个个案最多提醒一次，不自动对董事会发任何东西（发信的永远是业主自己）。
// 不引法条，不威胁：第二封只说“请求排议程”“抄送每位董事”，都是业主本来就能做的事。
import { createHash } from 'node:crypto';
import { addDays, fineToday } from './fine-dispute.mjs';
import { everyHomeUrl } from './every-home-link.mjs';
import { bindCaseMail } from './binding.mjs';
import { matterLine } from './matter-link.mjs';
import { noteEvent } from './note-event.mjs';
import { countNode } from './path-node.mjs';
import { asksForRecords } from './received-records.mjs';
import { cleanSubject, mailtoHref, parseSentLetter, stripQuoted } from './sent-letter.mjs';
import { isAutoReply, ownWords, replyKind, stepsAfterReply } from './reply-steps.mjs';
import { handLetterOwner } from './hand-letter.mjs';
export { cleanSubject, mailtoHref, parseSentLetter };

export const ESCALATION_DAYS = 14;
export const SECOND_DEADLINE_DAYS = 7;
const TAG = /\[FG-ES-([a-z0-9]{6,12})\]/i;

export const escalationReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export { escalationTag, newEscalationRef, newOutsideRef } from './thread-tags.mjs';
import { escalationTag, groupTag, newGroupRef, OUTSIDE_PREFIX, replyBy } from './thread-tags.mjs';
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 864e5) || ESCALATION_DAYS;
const isOutside = (ref) => String(ref).startsWith(OUTSIDE_PREFIX);
const longDate = (ymd) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** 第二封：引用第一封原文，期限 7 天，不回就请求排议程并抄送每位董事。 */
export function secondLetter({ letter, sentOn, subject = '', today = fineToday(), outside = false, answered = false }) {
  const due = longDate(addDays(today, SECOND_DEADLINE_DAYS));
  return [
    `On ${longDate(sentOn)} I wrote to you about the matter below${subject ? ` (${subject})` : ''}. ${answered ? 'I have your reply, and the matter is still open.' : 'I have not received a written reply.'}`,
    '',
    answered ? `Please tell me in writing by ${due} what will be done and by what date.` : `Please reply in writing by ${due}.`,
    '',
    // 小区以外的收信人没有“董事会议程”这回事，只约回信日期，不写后果。
    ...(outside ? [] : [`${answered ? 'If it is still open then' : 'If I do not hear from you by then'}, I will ask for this matter to be placed on the agenda of the next open board meeting, and I will send this correspondence to each director.`, '']),
    'My earlier letter follows.',
    '',
    String(letter || '').split('\n').map((l) => `> ${l}`).join('\n'),
  ].join('\n');
}

/** 业主发出信之后，我们回他的一句话。 */
export function sentAck(ref, { sentOn, due, hasRecipients }) {
  const days = daysBetween(sentOn, due);
  if (isOutside(ref)) return {
    subject: `We will check on your letter in ${days} days ${escalationTag(ref)}`,
    body: [
      `You told us you sent your letter on ${longDate(sentOn)}. The other side never sees us.`,
      '',
      `On ${longDate(due)} we will email you a second letter that is already written, for you to send yourself. We never send anything to them for you.`,
      '',
      'We cannot see their answer. If they answer first, reply to this email with the single word DONE and we will stop.',
      ...(matterLine(ref) ? ['', matterLine(ref)] : []),
    ].join('\n'),
  };
  return {
    subject: `We will check on your letter in ${days} days ${escalationTag(ref)}`,
    body: [
      `We saw your letter, sent on ${longDate(sentOn)}.`,
      '',
      `If the board has not answered by ${longDate(due)}, we will email you a second letter that is already written, for you to send yourself. We never send anything to the board for you.`,
      hasRecipients ? '' : 'We could not see who you sent it to. When the reminder comes, add the board\'s email address to the To line.',
      '',
      matterLine(ref),
      '',
      'If they answer first, reply to this email with the single word DONE and we will stop.',
    ].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n'),
  };
}

// 按事项加“把别人拉进来”的步骤（2026-12-18 jimmy：到期不理时业主能直接做什么）。按第一封信的主题认事项。
// 邻居扰民（读 20 个拖着的帖子：吵、烟味、停车、垃圾）：受影响的邻居一起记日期；对方是租客时，房东才是对协会负责的人。
const oneTap = (subject, body) => `mailto:?cc=${encodeURIComponent('contact@fretgone.com')}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const NEXT_STEPS = [
  {
    when: /enforce the community rules/i,
    steps: (sentOn, groupRef) => [
      'Bring others into it. Each is one tap, sent by you:',
      `1. Neighbors who see or hear the same thing. Add their addresses; we count the replies and send you the total in 7 days: ${oneTap(`Is this bothering you too? ${groupTag(groupRef)}`, `On ${sentOn} I asked our board to enforce a community rule and have had no written answer. If the same thing affects you, please press Reply all with your home and the dates and times you noticed it.`)}`,
      `2. If the neighbor rents, the owner of that home, who answers to the association for the tenant. Add their address: ${oneTap('Your tenant and the community rules', `On ${sentOn} I asked the board to enforce a community rule about conduct at your rental home and have had no written answer. As the owner of that home, please tell me within 7 days what you will do about it.`)}`,
    ],
  },
  // 违规通知没人回：同样情况没被罚的邻居是“选择性执行”的证据；账户上的罚款由管理公司记，让它先别记。
  {
    when: /reply to a violation notice/i,
    steps: (sentOn, groupRef) => [
      'Bring others into it. Each is one tap, sent by you:',
      `1. Neighbors with the same thing. Add their addresses; we count the replies and send you the total in 7 days: ${oneTap(`Do you have this too? ${groupTag(groupRef)}`, `I received a violation notice and on ${sentOn} I replied in writing; the board has not answered. If your home has the same thing, or you have been cited for it, please press Reply all and say which, and since when.`)}`,
      `2. The management company, which keeps your account. Add its address: ${oneTap('No charge on my account while my reply is unanswered', `On ${sentOn} I replied in writing to a violation notice and have had no answer. Please do not post a fine, late fee or interest to my account before the board has answered me in writing, and confirm this within 7 days.`)}`,
    ],
  },
  // 涨费、共用账单的依据要不到：邻居联名要同一份文件；还不给就用现成的特别会议请愿。
  {
    when: /basis for the assessment increase|a shared service charge|a fee only some homes pay/i,
    steps: (sentOn, groupRef) => [
      'Bring others into it:',
      `1. One tap. Add your neighbors' addresses; we count the replies and send you the total in 7 days: ${oneTap(`Do you want to see the numbers too? ${groupTag(groupRef)}`, `On ${sentOn} I asked the board in writing for the basis of a charge to our homes and have had no answer. If you want to see it too, please press Reply all with your home address.`)}`,
      '2. If enough owners answer, owners can petition for a special meeting on it. We collect the signatures: https://fretgone.com/#special-meeting-preview',
    ],
  },
  // 改动申请没回音（读 14 个拖着的帖子）：很多文件写了“超时视为批准”，钟从对方收到申请起算；邻居不反对是董事会最难绕开的话。
  {
    when: /request to approve a change to my home/i,
    steps: (sentOn, groupRef) => [
      'Before anything else: look in your documents for how many days the association has to decide. Some say a request with no decision in that time is approved. Do not start work unless yours says so and the time has passed.',
      '',
      'Bring others into it. Each is one tap, sent by you:',
      `1. Your neighbors. Add the ones next to you; we count the replies and send you the total in 7 days: ${oneTap(`Any objection to my change? ${groupTag(groupRef)}`, `On ${sentOn} I asked the association to approve a change to my home and have had no decision. If you have no objection, please press Reply all and say so, with your home address.`)}`,
      `2. The manager, to fix the date the clock started. Add their address: ${oneTap('Please confirm the date my application was received', `On ${sentOn} I submitted a request to approve a change to my home. Please confirm in writing the date it was received, who is reviewing it, and the date by which a decision is due under the governing documents.`)}`,
    ],
  },
  // 要记录没下文：很多州给“不给记录”定了价（加州查账流程见 court-records；佛州 HOA 见 §720.303(5)，2026-12-18 读过原文）。
  {
    when: /records? request|request: the (reserve study|management agreement|board election|board meeting)/i,
    steps: (sentOn, groupRef, every) => [
      'Withholding records can cost the association money:',
      '- California: small claims court can award up to $500 for each written request it unreasonably denied.',
      '- Florida HOA: if you sent it by certified mail and got no access within 10 business days, you can claim actual damages, or $50 a day for up to 10 days.',
      '- Your state, step by step: https://fretgone.com/#court-records-preview',
      '',
      // 给得出链接时，走“问问每一户”：各户表态、按户计数、结果交回董事会，比抄送回复全部多走到底（2026-12-23）。
      ...(every ? ['Bring every home into it. This page says what you asked for and that no answer has come. Each home answers on its own page, and the board can see the count. With no owner list you get one link to pass on. Nothing goes out until you send it:', every] : ['Bring others into it. One tap, sent by you:',
      `Neighbors who want the same records. Add their addresses; we count the replies and send you the total in 7 days: ${oneTap(`Do you want to see the records too? ${groupTag(groupRef)}`, `On ${sentOn} I asked in writing for our association's records and have had no answer. If you want to see them too, please press Reply all with your home address.`)}`]),
    ],
  },
];
// 没有专门步骤的事项（2026-12-24：读帖里写给董事会之后最常见的下一步是开会和叫上别的住户；开会已在第二封里）。
const otherHomes = (sentOn, groupRef) => [
  'If other homes have the same question or problem, bring them in. One tap, sent by you:',
  `Add your neighbors' addresses; we count the replies and send you the total in 7 days: ${oneTap(`Do you have the same question? ${groupTag(groupRef)}`, `On ${sentOn} I wrote to our board about a matter and have had no written answer. If you have the same question or the same problem, please press Reply all with your home address.`)}`,
];
// 写给小区以外的人没回：自己这边的董事会（或其他董事）知道一声。
const tellYourSide = (subject, sentOn) => /owed to our association/i.test(subject)
  ? ['Tell the other directors that no answer has come:', oneTap('No answer yet on the refund', `On ${sentOn} I wrote asking for the refund owed to our association and have had no written answer. I am letting you know so we can decide the next step together.`)]
  : ['If your home has an association, you can let the board know that no answer has come:', oneTap('No answer to a letter about my home', `On ${sentOn} I sent a letter about "${subject}" and have had no written answer. I am letting you know. If this is something the association handles, please tell me in writing.`)];
export const nextSteps = (subject, sentOn, groupRef = newGroupRef(), every = '') => NEXT_STEPS.find((n) => n.when.test(String(subject || '')))?.steps(sentOn, groupRef, every) ?? [];

export function reminderEmail(ref, c) {
  const subject = `Second request — ${c.subject || 'my earlier letter'} ${escalationTag(ref)}`;
  const outside = isOutside(ref);
  const days = c.follow_due ? daysBetween(c.sent_on, c.follow_due) : ESCALATION_DAYS;
  // 对方回过信（c.answered）：第二封不能再说“没收到回复”。
  const body = secondLetter({ letter: c.letter, sentOn: c.sent_on, subject: c.subject, today: c.today, outside, answered: !!c.answered });
  // 小区以外的收信人：第二封里没有我们，主题也不带编号。
  const href = mailtoHref(outside ? { to: c.to || [], cc: '', subject: subject.replace(` ${escalationTag(ref)}`, ''), body } : { to: c.to || [], subject, body });
  const steps = outside ? tellYourSide(String(c.subject || ''), longDate(c.sent_on))
    : nextSteps(c.subject, longDate(c.sent_on), newGroupRef(), asksForRecords(c.letter) ? everyHomeUrl(`ES:${ref}`) : '')
  if (!steps.length) steps.push(...otherHomes(longDate(c.sent_on), newGroupRef()));
  if (c.answered) {
    const after = stepsAfterReply(c.kind, { to: c.to || [], subject: c.subject, every: asksForRecords(c.letter) ? everyHomeUrl(`ES:${ref}`) : '' });
    return {
      subject: `${days} days have passed. They replied: your next step ${escalationTag(ref)}`,
      body: [
        `It has been ${days} days since your letter of ${longDate(c.sent_on)}, and they have written back. If that settled it, reply with the single word DONE and we will close this.`,
        '',
        ...(after.length ? [...after, '', 'Or, if the matter is simply still open, send this second letter.'] : ['If the matter is still open, here is a second letter for you to send. It asks what will be done and by what date.']),
        '',
        `Send it in one tap: ${href}`,
        '',
        '----- the second letter -----',
        body,
        '----- end -----',
        ...(matterLine(ref) ? ['', matterLine(ref)] : []),
      ].join('\n'),
    };
  }
  return {
    subject: `${days} days have passed. Here is your second letter ${escalationTag(ref)}`,
    body: [
      `It has been ${days} days since your letter of ${longDate(c.sent_on)}. If they have not answered, here is a second letter for you to send. It quotes your first letter${outside ? ' and gives them 7 more days.' : ', gives them 7 more days, and says you will ask for the matter to go on the agenda of the next open board meeting and send it to each director.'}`,
      '',
      `Send it in one tap: ${href}`,
      '',
      '----- the second letter -----',
      body,
      '----- end -----',
      '',
      ...(steps.length ? [...steps, ''] : []),
      'If they have answered, reply with the single word DONE and we will close this.',
      ...(matterLine(ref) ? ['', matterLine(ref)] : []),
    ].join('\n'),
  };
}

export const doneAck = (ref) => ({ subject: `Closed ${escalationTag(ref)}`, body: 'Closed. We will not send anything else about this letter.' });

export const answeredNote = (ref, from, today, after = /** @type {string[]} */ ([])) => ({
  subject: `${String(from).slice(0, 80)} replied to your letter ${escalationTag(ref)}`,
  body: [
    `${String(from).slice(0, 120)} replied on the thread on ${longDate(today)} (we were copied).`,
    '',
    'We cannot tell whether this settles it, so we have not stopped the reminder. If it does, reply to this email with the single word DONE and we will stop. If not, we will keep waiting and send your next step on the date we told you.',
    ...(after.length ? ['', ...after] : []),
    ...(matterLine(ref) ? ['', matterLine(ref)] : []),
  ].join('\n'),
});
export const reopenAck = (ref, due) => ({ subject: `Reopened ${escalationTag(ref)}`, body: `Reopened. If there is no answer by ${longDate(due)}, we will email you the second letter.` });
const isReopen = (body) => /^\s*reopen\b/i.test(stripQuoted(body).split('\n').find((l) => l.trim()) || '');
const isDone = (body) => /^\s*done\b/i.test(stripQuoted(body).split('\n').find((l) => l.trim()) || '');

/** 这一路认“自动回复”看信头：邮件组转来的信（只有 List-Id 或 Precedence: list）是真回信，和 unanswered-mail.mjs 的 automated 不同。 */
export const autoReplyHeader = (h) => (h.get('auto-submitted') || 'no').toLowerCase() !== 'no' || h.has('x-autoreply') || /bulk|junk|auto_reply/i.test(h.get('precedence') || '');

// 公共邮箱：同一个域名说明不了是同一家。
const PUBLIC_MAIL = /^(?:(?:gmail|googlemail|ymail|rocketmail|msn|icloud|aol|protonmail|foxmail)\.com|(?:yahoo|hotmail|outlook|live|gmx)\.[a-z]{2,3}(?:\.[a-z]{2})?|(?:[a-z0-9-]+\.)?rr\.com|me\.com|mac\.com|proton\.me|pm\.me|comcast\.net|att\.net|sbcglobal\.net|bellsouth\.net|verizon\.net|cox\.net|charter\.net|spectrum\.net|earthlink\.net|frontier\.com|windstream\.net|centurylink\.net|q\.com|optonline\.net|juno\.com|netzero\.net|mail\.com|zoho\.com|yandex\.com|fastmail\.com|hey\.com|qq\.com|163\.com|126\.com|sina\.com|agentmail\.to)$/;
const domainOf = (address) => String(address || '').toLowerCase().split('@')[1] || '';

/** 回信的是不是对方：原收件人本人，或者和某个原收件人同一个公司域名（同事接手回的）。业主自己也在那个域名时分不出，只认本人。 */
export function fromOtherSide(sender, recipients, owner) {
  const to = (recipients || []).map((x) => String(x).toLowerCase());
  if (to.includes(sender)) return true;
  const domain = domainOf(sender);
  return !!domain && !PUBLIC_MAIL.test(domain) && domain !== domainOf(owner) && to.some((x) => domainOf(x) === domain);
}

/** 给 AI 的回信前写明是谁写的，格式同 invite.mjs。From 头里认得出姓名就带上。 */
export const signedBy = (from, sender) => {
  const name = /^\s*"?([^"<]*?)"?\s*</.exec(String(from || ''))?.[1]?.replace(/\s+/g, ' ').trim().slice(0, 80) || '';
  return name && !name.includes('=?') && name.toLowerCase() !== sender ? `${name} (${sender}) wrote:` : `${sender} wrote:`;
};

/** 收到带标签的邮件：业主发出的信 → 记个案；业主回 DONE → 关。返回 true 表示这封邮件归我们处理。 */
export async function handleEscalationMail({ db, send, subject, body, sender, recipients, mailbox = 'contact@fretgone.com', today = fineToday(), signed = false, auto: autoHeader = false, told = false, from = '', step = /** @type {((due: { vid?: string, who?: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const ref = escalationReference(subject);
  if (!ref || !sender || sender === mailbox) return false;
  const [existing] = await db`select reference, owner_email, stage, recipients, subject, letter from fretgone.escalation_case where reference=${ref}`;
  if (existing) {
    // 线上有人回复全部（带着我们的地址和标签）：每个人第一次回复时告诉业主一声。
    // 不自动停提醒：邻居、律师也在线上，我们分不出“这是不是董事会的答复”，由业主回 DONE 来停。
    if (sender !== existing.owner_email) {
      const fromAddressee = fromOtherSide(sender, existing.recipients, existing.owner_email);
      const auto = autoHeader || isAutoReply(body);
      await noteEvent(db, 'reply_received', ref, { from: sender, addressee: fromAddressee, auto, kind: fromAddressee && !auto ? replyKind(body) : '', stage: existing.stage, subject: existing.subject || '', text: ownWords(body).slice(0, 2000) });
      // 信头标明是自动回复的不算回信：记一笔就完，不通知、不占这个人的第一次。
      if (autoHeader) return true;
      if (existing.stage === 'waiting' || existing.stage === 'reminded') {
        const words = ownWords(body).slice(0, 2000);
        const taken = signed && fromAddressee && !auto && words ? await replyStep(db, existing, sender, `${signedBy(from, sender)}\n${words}`, step) : false;
        const [seen] = await db`select 1 as seen from fretgone.funnel_event where flow='escalation' and step='reply' and ref=${ref} and detail=${sender}`;
        if (!seen) {
          await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('escalation', 'reply', ${ref}, ${sender})`.catch(() => {});
          // 回信的是收信人本人（不是被抄进来的邻居）才按回法给下一步。
          const addressee = fromAddressee && !auto;
          const kind = addressee ? replyKind(body) : '';
          if (addressee) await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('escalation', 'answered', ${ref}, ${kind})`.catch(() => {});
          const after = stepsAfterReply(kind, { to: [sender], subject: existing.subject || '' });
          // AI 已经接手在写下一步的，不再另发这封固定的：同一封回信，业主一分钟里收到两封，说法还不一样（2026-12-26 走一遍时看到）。
          if (!taken && !told) await send(existing.owner_email, answeredNote(ref, sender, today, after)).catch((e) => console.error('Escalation answered note failed:', e.message));
        }
      }
      return true;
    }
    if (existing.stage !== 'closed' && isDone(body)) {
      await db`update fretgone.escalation_case set stage='closed', updated_at=now() where reference=${ref}`;
      await send(sender, doneAck(ref)).catch((e) => console.error('Escalation close ack failed:', e.message));
      await countNode(db, existing.stage === 'reminded' ? 'letter/second' : 'letter/first', 'closed', ref);
    } else if (existing.stage === 'closed' && isReopen(body)) {
      await db`update fretgone.escalation_case set stage='waiting', follow_due=${addDays(today, ESCALATION_DAYS)}, updated_at=now() where reference=${ref}`;
      await send(sender, reopenAck(ref, addDays(today, ESCALATION_DAYS))).catch((e) => console.error('Escalation reopen ack failed:', e.message));
    } else if (existing.stage !== 'closed' && !(recipients || []).some((r) => ![sender, mailbox].includes(String(r).toLowerCase())) && ownWords(body).length <= 600) {
      // 只认单独发给我们的短回话：他写给对方的信（原信重投、第二封、回复全部）里也会有“拒绝”这样的字。
      // 业主自己告诉我们对方怎么回的（对方没抄送我们时）：原来整封没人理。
      const kind = replyKind(body);
      const after = stepsAfterReply(kind, { to: existing.recipients || [], subject: existing.subject || '' });
      if (after.length) {
        await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('escalation', 'answered', ${ref}, ${kind})`.catch(() => {});
        await send(sender, { subject: `Your next step ${escalationTag(ref)}`, body: after.join('\n') }).catch((e) => console.error('Escalation next step failed:', e.message));
      }
    }
    return true;
  }
  const sent = parseSentLetter({ subject, body, sender, recipients, mailbox });
  if (isOutside(ref)) sent.letter = sent.letter.replace(/^\s*To:.*\n+/, ''); // “寄了”那封开头的 To: 行只是告诉我们寄给了谁
  if (sent.letter.length < 40) return true; // 不是一封信（空的、只有一句），不记
  // 信里写了明确的答复日期就用那天（thread-tags.mjs replyBy），否则 14 天。
  const due = replyBy(sent.letter, today) || addDays(today, ESCALATION_DAYS);
  const created = await db`insert into fretgone.escalation_case (reference, owner_email, recipients, subject, letter, stage, sent_on, follow_due)
    values (${ref}, ${sender}, ${db.array(sent.to)}::text[], ${sent.subject}, ${sent.letter}, 'waiting', ${today}, ${due}) on conflict do nothing returning reference`;
  if (created.length) {
    // 这封信立了案，发件人就是业主：邮箱和点出这封信的浏览器记成同一个人（发件邮箱核验过才记）。
    if (signed) await bindCaseMail(db, ref, sender);
    await send(sender, sentAck(ref, { sentOn: today, due, hasRecipients: sent.to.length > 0 })).catch((e) => console.error('Escalation ack failed:', e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('escalation', 'letter_seen', ${ref})`.catch(() => {});
    await countNode(db, 'letter/first', 'reached', ref);
  }
  return true;
}

/** 这封信是在哪段网页对话里点出去的。取最早那一次：案号印在标题上，收信人之后也看得到，后来的点击不能把对话认到别人头上。 */
export async function tappedFrom(db, ref) {
  const [tap] = await db`select vid from fretgone.funnel_event where flow='letter_ref' and ref=${ref} and vid is not null order by id limit 1`.catch(() => []);
  return tap;
}

/**
 * AI 那一步接在哪：网页点出去的信接回那个浏览器的对话；从邮件对话里代寄的信接回寄件人的邮件卷宗（按寄件人加标题存）。
 * 邮件这一种以存稿里记的键为准，后来有谁点过链接也不改认。
 */
export async function talkTarget(db, ref) {
  const [sent] = await db`select detail from fretgone.funnel_event where flow='hand_letter' and step='sent' and strpos(detail, ${`"case":${JSON.stringify(ref)}`}) > 0 order by id desc limit 1`.catch(() => []);
  let d = {};
  try { d = JSON.parse(sent?.detail || '{}'); } catch {}
  if (String(d.key || '').startsWith('email:')) return { key: d.key, to: { who: d.key.slice(6) }, extra: { thread: String(d.subject || '') } };
  const tap = await tappedFrom(db, ref);
  return tap ? { key: `web:${tap.vid}`, to: { vid: tap.vid }, extra: {} } : undefined;
}

/**
 * 对方回信到了：和到期走同一条路（lib/fretgone/brain/due-step.ts）。只认收信人本人、不是自动回复、发信域名核验过的；
 * 认得出网页对话才记待办。原来同一回信人只接第一次：董事会第二次回信说哪天开会，我们一声没吭（2026-12-26）。
 * 现在每封不一样的回信都接，同一封不接两遍，一案一人最多 MOST_REPLIES 封，免得和对方的机器人来回。回 true 表示 AI 接手了。FRETGONE_REPLY_LIVE=0 关。
 * 收信在一个事务里，网站读不到还没提交的待办，所以 step 只把它交给收信程序，提交以后再叫网站。
 */
const MOST_REPLIES = 8;
export async function replyStep(db, c, sender, reply, step) {
  if (process.env.FRETGONE_REPLY_LIVE === '0' || !reply) return false;
  const target = await talkTarget(db, c.reference);
  if (!target) return false;
  const mark = `${sender}|${createHash('sha256').update(reply.replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 16)}`;
  const had = (await db`select detail from fretgone.funnel_event where flow='escalation' and step='reply_ai' and ref=${c.reference}`).map((r) => String(r.detail));
  if (had.includes(mark) || had.filter((d) => d.startsWith(`${sender}|`)).length >= MOST_REPLIES) return false;
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('escalation', 'reply_ai', ${c.reference}, ${mark})`;
  const [made] = await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${target.key}, 'waiting', ${JSON.stringify({ case: c.reference, letter: c.letter, reply, ...target.extra })}) returning id::int as id`;
  step?.({ ...target.to, id: made.id });
  return true;
}

/** 到期的个案：先改状态再发，绝不重复发。 */
export async function escalationClock({ db, send, today = fineToday(), step = /** @type {((due: { vid?: string, who?: string, id: number }) => Promise<unknown>) | undefined} */ (undefined) }) {
  const due = await db`update fretgone.escalation_case set stage='reminded', updated_at=now()
    where stage='waiting' and follow_due <= ${today}
    returning reference, owner_email, recipients, subject, letter, to_char(sent_on,'YYYY-MM-DD') as sent_on, to_char(follow_due,'YYYY-MM-DD') as follow_due`;
  for (const c of due) {
    const [got] = await db`select detail from fretgone.funnel_event where flow='escalation' and step='answered' and ref=${c.reference} order by created_at desc limit 1`.catch(() => []);
    const remind = () => send(c.owner_email, reminderEmail(c.reference, { ...c, to: c.recipients || [], today, answered: !!got, kind: got?.detail || '' })).catch((e) => console.error('Escalation reminder failed:', c.reference, e.message));
    const target = await talkTarget(db, c.reference);
    // 我们代寄的信：AI 那一步写好下一封、连同回 YES 就寄一起发给他（hand-letter.mjs），固定的催办信只在那一步没走成时发，免得两封。
    const waitForAi = Boolean(target && step && await handLetterOwner(db, c.reference).catch(() => ''));
    if (!waitForAi) await remind();
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('escalation', 'reminded', ${c.reference})`.catch(() => {});
    // 业主没回 DONE，也可能是对方回了、他还没说：有别人回过信的，不算不理。
    const [answered] = await db`select 1 as seen from fretgone.funnel_event where flow='escalation' and step='reply' and ref=${c.reference} limit 1`.catch(() => [true]);
    if (!answered) await countNode(db, 'letter/first', 'ignored', c.reference);
    await noteEvent(db, 'follow_due', c.reference, { sent_on: c.sent_on, to: c.recipients || [], subject: c.subject, replied: !!answered }, target?.key ?? null);
    // 认得出对话的记一条待办，叫网站让 AI 在原对话里走一步、得出要说的话（lib/fretgone/brain/due-step.ts，目前只对团队测试生效）。
    // 不等它答完：收信程序别被一次长回答卡住。
    // 叫 AI 走一步时递给模型的那一句里的天数用实际过了几天（due-step.ts dueNotice）。
    if (target) {
      const [made] = await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${target.key}, 'waiting', ${JSON.stringify({ case: c.reference, letter: c.letter, days: daysBetween(c.sent_on, today), ...target.extra })}) returning id::int as id`.catch((e) => { console.error('Due step not noted:', c.reference, e.message); return []; });
      if (made && step) void step({ ...target.to, id: made.id }).then((said) => (waitForAi && !said ? remind() : undefined)).catch((e) => { console.error('Due step not run:', c.reference, e.message); return waitForAi ? remind() : undefined; });
      else if (waitForAi) await remind();
    }
    await countNode(db, 'letter/second', 'reached', c.reference);
  }
  return due.length;
}
