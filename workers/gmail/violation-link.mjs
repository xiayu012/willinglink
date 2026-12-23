// 违规案里每个人自己的链接（2026-12-23）：董事、业主、邻居、听证委员各一条，点开就是他那一面，不登录。
// 链接里放“人的编号.签名”，签名同 matter-link.mjs 的做法；编号随机，签名防猜，换身份只能换链接。
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const secret = () => process.env.FRETGONE_MATTER_SECRET?.trim() || process.env.GOOGLE_GMAIL_CLIENT_SECRET?.trim() || '';
const ID = /^[a-z0-9]{20}$/;

export const newPersonId = () => randomBytes(20).toString('hex').slice(0, 20);
export const newCaseRef = () => randomBytes(5).toString('hex');

/** kind 隔开不同功能的链接：董事书面同意（board-consent.mjs）也用这套，但两边的链接不能互相打开。 */
export function personKey(id, kind = 'violation') {
  const key = secret();
  if (!key || !ID.test(String(id))) return '';
  return `${id}.${createHmac('sha256', key).update(`${kind}:${id}`).digest('hex').slice(0, 32)}`;
}

export function personFromKey(key, kind = 'violation') {
  const [id, sig] = String(key || '').split('.');
  if (!ID.test(id || '') || !sig) return null;
  const want = personKey(id, kind).split('.')[1];
  if (!want || want.length !== sig.length) return null;
  return timingSafeEqual(Buffer.from(want), Buffer.from(sig)) ? id : null;
}

const base = () => (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
export const caseUrl = (id) => `${base()}/violation/${personKey(id)}`;
/** 点开就是取景框的那条链接。 */
export const cameraUrl = (id) => `${caseUrl(id)}/photo`;
