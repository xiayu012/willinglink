// 特别摊派里每个人自己的链接（2026-12-23）：董事和业主各一条，点开就是他那一面，不登录。做法同 violation-link.mjs，签名的前缀不同，两边的链接不能互用。
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const secret = () => process.env.FRETGONE_MATTER_SECRET?.trim() || process.env.GOOGLE_GMAIL_CLIENT_SECRET?.trim() || '';
const ID = /^[a-z0-9]{20}$/;

export const newPersonId = () => randomBytes(20).toString('hex').slice(0, 20);
export const newCaseRef = () => randomBytes(5).toString('hex');

export function personKey(id) {
  const key = secret();
  if (!key || !ID.test(String(id))) return '';
  return `${id}.${createHmac('sha256', key).update(`assessment:${id}`).digest('hex').slice(0, 32)}`;
}
export function personFromKey(key) {
  const [id, sig] = String(key || '').split('.');
  if (!ID.test(id || '') || !sig) return null;
  const want = personKey(id).split('.')[1];
  if (!want || want.length !== sig.length) return null;
  return timingSafeEqual(Buffer.from(want), Buffer.from(sig)) ? id : null;
}
const base = () => (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
export const assessmentUrl = (id) => `${base()}/assessment/${personKey(id)}`;
