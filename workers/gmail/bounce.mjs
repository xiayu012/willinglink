// 代寄的信被退回：告诉寄信人是哪个地址没送到，并停掉这封信的答复倒计时（hand-letter.mjs 寄出时建的个案）。
// 退信通知的主题通常是 “Delivery Status Notification”，不带编号；编号在它附带的原信标题里，所以要翻遍各层。
// 只认“确定没送到”：临时延迟（Action: delayed）不算。案号印在标题上，光有它能伪造退信，所以还要两样都对上：
// 退信引用了我们寄出的那封的 Message-ID（去已发邮件里查得到），且写明的失败地址是那封真寄过的地址。
import { handLetterOwner } from './hand-letter.mjs';
import { cleanSubject } from './sent-letter.mjs';
import { escalationReference } from './escalation.mjs';

const DAEMON = /^(mailer-daemon|postmaster|microsoftexchange[0-9a-f]*)@/i;
const ADDRESS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

/** 把整封退信摊成文字：每层的头写成 “名: 值”，再接正文。 */
async function flatten(part, messageId, api) {
  if (!part) return '';
  const lines = (part.headers || []).map((h) => `${h.name}: ${h.value}`);
  let data = part.body?.data;
  const readable = /^(text\/|message\/)/i.test(part.mimeType || '');
  if (!data && readable && part.body?.attachmentId) data = (await api(`/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(part.body.attachmentId)}`).catch(() => ({}))).data;
  if (data && readable) lines.push('', Buffer.from(data, 'base64url').toString('utf8'));
  for (const child of part.parts || []) lines.push(await flatten(child, messageId, api));
  return lines.join('\n');
}

export function bounceNotice({ failed, others, subject, letter }) {
  return {
    subject: `Not delivered: ${cleanSubject(subject) || 'your letter'}`,
    body: [
      `The letter we sent for you did not reach ${failed.join(', ')}. The mail came back.`,
      '',
      others.length
        ? `No bounce came back for ${others.join(', ')}, so we are still counting the days for a reply.`
        : 'We have stopped counting the days for a reply, and we will not send you the follow-up reminder for this letter.',
      '',
      'Please check the address before you send it again. This is the letter:',
      '',
      String(letter || '').split('\n').map((l) => `> ${l}`).join('\n'),
    ].join('\n'),
  };
}

const addresses = (s) => (String(s || '').match(ADDRESS) || []).map((a) => a.toLowerCase());
const header = (m, name) => (m.payload?.headers || []).find((h) => h.name.toLowerCase() === name)?.value || '';

/** 退信引用的 Message-ID 里，哪些是我们寄出过的代寄信：回每一封的案号和收件地址。 */
async function quotedLetters(text, api) {
  const lines = text.match(/^(?:Message-ID|In-Reply-To|References|Original-Message-ID|X-Original-Message-ID):.*(?:\n[ \t].*)*/gim) || [];
  const ids = [...new Set([...lines.join('\n').matchAll(/<([^<>\s"]+@[^<>\s"]+)>/g)].map((m) => m[1]))].slice(0, 8);
  const letters = [];
  for (const id of ids) {
    const found = await api(`/messages?q=${encodeURIComponent(`rfc822msgid:${id}`)}&maxResults=3`);
    for (const { id: gmailId } of found.messages || []) {
      const sent = await api(`/messages/${encodeURIComponent(gmailId)}?format=metadata&metadataHeaders=Subject&metadataHeaders=To`);
      const ref = (sent.labelIds || []).includes('SENT') && escalationReference(header(sent, 'subject'));
      if (ref) letters.push({ ref, to: addresses(header(sent, 'to')) });
    }
  }
  return letters;
}

/** 代寄信的退信归它了，回 true（证据不够的只记日志、什么都不动）；别的邮件返回 false，原来的流程照走。 */
export async function handleBounce({ db, send, message, sender, api }) {
  if (!DAEMON.test(String(sender || ''))) return false;
  const text = await flatten(message.payload, message.id, api);
  const actions = [...text.matchAll(/^Action:\s*(\w+)/gim)].map((m) => m[1].toLowerCase());
  const delayed = actions.length ? !actions.includes('failed') : /^Subject:.*\bdelay/im.test(text);
  // 写明的失败地址：有逐个收件人的投递状态时只取失败的那几段；否则只看 X-Failed-Recipients。
  const named = actions.length
    ? text.split(/(?=^Final-Recipient:)/im).filter((b) => /^Final-Recipient:/i.test(b) && /^Action:\s*failed/im.test(b)).map((b) => b.split('\n')[0])
    : text.match(/^X-Failed-Recipients:.*$/gim) || [];
  const hit = new Set(addresses(named.join('\n')));
  const letters = delayed || !hit.size ? [] : await quotedLetters(text, api);
  const letter = letters.find((l) => l.to.some((a) => hit.has(a)));
  const ref = letter?.ref || escalationReference(text);
  if (!ref) return false;
  const owner = await handLetterOwner(db, ref);
  if (!owner) return false;
  const [c] = await db`select recipients, subject, letter from fretgone.escalation_case where reference=${ref}`;
  if (!c) return false;
  const all = (c.recipients || []).map((a) => String(a).toLowerCase());
  const failed = letter ? letter.to.filter((a) => hit.has(a) && a !== owner.toLowerCase()) : [];
  if (!failed.length) {
    console.warn('Bounce ignored, not proven:', ref, message.id);
    return true;
  }
  // 同一个地址退两次只说一次。
  const told = await db`select detail from fretgone.funnel_event where flow='hand_letter_bounce' and ref=${ref}`;
  const before = new Set(told.flatMap((r) => String(r.detail).split(',')));
  if (failed.every((a) => before.has(a))) return true;
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('hand_letter_bounce', 'bounced', ${ref}, ${failed.join(',')})`;
  const others = all.filter((a) => !failed.includes(a) && !before.has(a));
  if (!others.length) await db`update fretgone.escalation_case set stage='closed', updated_at=now() where reference=${ref}`;
  await send(owner, bounceNotice({ failed, others, subject: c.subject, letter: c.letter })).catch((e) => console.error('Bounce notice failed:', ref, e.message));
  return true;
}
