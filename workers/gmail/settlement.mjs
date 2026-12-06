import { createHash, randomUUID } from 'node:crypto';
import { collectAttachmentParts, parseAddressList } from './mail-parts.mjs';

const fileLimit = 4 * 1024 * 1024;
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

export async function storeSettlementMail(db, { message, headers, body, mailbox, api }) {
  const [existing] = await db`select 1 from fretgone.settlement_mail where gmail_message_id=${message.id}`;
  if (existing) return true;
  const sender = parseAddressList(headers.get('from'));
  if (sender.length !== 1) return false;
  const at = mailbox.lastIndexOf('@');
  const prefix = `${mailbox.slice(0, at)}+settlement-`;
  const domain = mailbox.slice(at);
  const addresses = parseAddressList([headers.get('to'), headers.get('cc'), headers.get('delivered-to')].filter(Boolean).join(','));
  const keys = [...new Set(addresses.filter((address) => address.startsWith(prefix) && address.endsWith(domain))
    .map((address) => address.slice(prefix.length, -domain.length)).filter((key) => /^[a-f0-9]{32}$/.test(key)))];
  if (keys.length > 1) return false;
  const replyTo = headers.get('in-reply-to')?.trim() || '';
  const [record] = await db`select id,owner_email,hoa_email,gmail_thread_id from fretgone.settlement_case
    where (forward_key=${keys[0] || ''} and owner_email=${sender[0]})
       or (gmail_thread_id=${message.threadId || ''} and (owner_email=${sender[0]} or hoa_email=${sender[0]}))
       or (gmail_thread_id is null and data->'pendingMail'->>'messageId'=${replyTo} and hoa_email=${sender[0]})
    order by case
      when forward_key=${keys[0] || ''} and owner_email=${sender[0]} then 0
      when gmail_thread_id=${message.threadId || ''} then 1
      else 2
    end limit 1`;
  if (!record) return false;
  const files = [];
  let total = 0;
  for (const part of collectAttachmentParts(message.payload)) {
    let type = part.mimeType?.toLowerCase();
    const genericPdf = type === 'application/octet-stream' && /\.pdf$/i.test(part.filename);
    if (!genericPdf && !['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'message/rfc822', 'text/plain'].includes(type)) continue;
    if (Number(part.declaredSize || 0) > fileLimit - total || files.length >= 6) continue;
    const bytes = Buffer.from(part.inlineData || (await api(`/messages/${encodeURIComponent(message.id)}/attachments/${encodeURIComponent(part.attachmentId)}`)).data || '', 'base64url');
    if (!bytes.length || bytes.length > fileLimit - total) continue;
    if (genericPdf) {
      if (bytes.subarray(0, 5).toString() !== '%PDF-') continue;
      type = 'application/pdf';
    }
    total += bytes.length;
    files.push({ name: part.filename.slice(0, 180), type, bytes });
  }
  const rfcId = headers.get('message-id');
  await db.savepoint(async (tx) => {
    const [inserted] = await tx`insert into fretgone.settlement_mail
      (gmail_message_id,case_id,party,rfc_message_id,subject,body,received_at)
      values (${message.id},${record.id},${sender[0] === record.owner_email ? 'owner' : 'hoa'},
        ${rfcId && /^<[^<>\s]+>$/.test(rfcId) ? rfcId : null},
        ${(headers.get('subject') || '').slice(0, 500)},${body.slice(0, 80_000)},
        ${message.internalDate ? new Date(Number(message.internalDate)) : new Date()})
      on conflict do nothing returning gmail_message_id`;
    if (!inserted) return;
    for (const file of files) {
      await tx`insert into fretgone.settlement_evidence (id,case_id,name,type,original,digest)
        values (${randomUUID()},${record.id},${file.name},${file.type},${file.bytes},${digest(file.bytes)})
        on conflict (case_id,digest) do nothing`;
    }
    await tx`update fretgone.settlement_case set data=data-'draft'-'analysis'-'researchLeads'-'researchStatus',version=version+1 where id=${record.id}`;
  });
  return true;
}
