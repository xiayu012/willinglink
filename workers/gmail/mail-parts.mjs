import { createHash } from 'node:crypto';

const EMAIL = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/;

export function parseMailboxAddress(value) {
  if (typeof value !== 'string') return null;
  const match = value.match(/<\s*([^<>\s]+@[^<>\s]+)\s*>/) || value.match(/(^|[\s,;])([^\s,;<>]+@[^\s,;<>]+)(?=$|[\s,;])/);
  const address = (match?.[1] && match[0].includes('<') ? match[1] : match?.[2])?.trim().toLowerCase();
  return address && EMAIL.test(address) && address.length <= 254 ? address : null;
}

export function parseAddressList(value) {
  if (typeof value !== 'string') return [];
  return [...new Set(value.split(/,(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)/).map(parseMailboxAddress).filter(Boolean))];
}

export function collectAttachmentParts(part, result = []) {
  if (!part || typeof part !== 'object') return result;
  if (part.filename && (part.body?.attachmentId || part.body?.data)) {
    const inlineData = typeof part.body?.data === 'string' ? part.body.data : null;
    const attachmentId = part.body?.attachmentId || (inlineData
      ? `inline-${createHash('sha256').update(inlineData).digest('hex')}`
      : '');
    result.push({
      attachmentId,
      inlineData,
      filename: String(part.filename).slice(0, 250),
      mimeType: String(part.mimeType || 'application/octet-stream').toLowerCase(),
      declaredSize: Number(part.body.size || (inlineData ? Math.ceil(inlineData.length * 3 / 4) : 0)),
    });
  }
  for (const child of part.parts || []) collectAttachmentParts(child, result);
  return result;
}
