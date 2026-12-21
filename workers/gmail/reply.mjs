const EMAIL = /[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?/g;
const ID = /^<[^<>\s\x00-\x1f\x7f]+>$/;
const REFERENCES = /^(<[^<>\s\x00-\x1f\x7f]+>)(\s+<[^<>\s\x00-\x1f\x7f]+>)*$/;
const MESSAGE_ID = /^[^\s\x00-\x1f\x7f]+$/;
const IDR_TRIGGER = /\b(?:internal dispute resolution|idr)\b/i;

// 2026-12-21 逐封读信时发现：这里原来是上线试跑用的占位字“test idr”，而且会发给业主和董事会全部收件人。
// 现在只回业主本人，写明接下来怎么走；董事会那边由业主自己联系，我们不代发。
export const IDR_REPLY_BODY = [
  'We have a copy of your request to resolve this with the board.',
  '',
  'Your letter asks the board to respond within 14 days. This note went only to you, not to the board.',
  '',
  'If the board answers, or if the 14 days pass with no answer, tell our AI assistant at https://fretgone.com what happened. It prepares the next step with you.',
  '',
  'Keep your letter and every reply. They show when you asked.',
  '',
  'FretGone',
].join('\n');

// Recognize the website's IDR request, not unrelated messages or subsequent replies.
export function isIdrRequest(body) {
  return typeof body === 'string' && IDR_TRIGGER.test(body);
}

export function buildIdrReply(message, mailbox) {
  const headers = new Map((message.payload?.headers || []).map(h => [h.name.toLowerCase(), h.value || '']));
  const subject = headers.get('subject') || '';
  const original = headers.get('message-id') || '';
  const references = (headers.get('references') || '').replace(/\s+/g, ' ').trim();
  const senderHeader = headers.get('from') || '';
  const sender = senderHeader.match(EMAIL) || [];
  const cc = (headers.get('cc') || '').match(EMAIL) || [];
  if (sender.length !== 1 || sender[0].toLowerCase() === mailbox || !cc.some(v => v.toLowerCase() === mailbox) || !message.threadId || !ID.test(original)) return null;
  if (references && !REFERENCES.test(references)) return null;
  if (typeof message.id !== 'string' || !MESSAGE_ID.test(message.id)) return null;
  if (!subject || /[\r\n\x00-\x1f\x7f]/.test(subject)) return null;
  // 往来回信（董事会点“全部回复”时会带着原文）不是新的申请。
  if (/^\s*(re|fwd?)\s*:/i.test(subject)) return null;
  // 抄送里要另有收件人（董事会）才算一封真的申请；但回信只给业主。
  const others = [...(headers.get('to') || '').match(EMAIL) || [], ...cc].filter(v => ![mailbox, sender[0].toLowerCase()].includes(v.toLowerCase()));
  if (!others.length) return null;
  const to = [sender[0]];
  return {
    sourceMessageId: message.id,
    to,
    threadId: message.threadId,
    originalId: original,
    references: references || null,
    subject,
    body: IDR_REPLY_BODY,
  };
}
