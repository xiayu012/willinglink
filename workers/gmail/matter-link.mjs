// 事项页的链接（2026-12-17，jimmy：每件事都能拉别人进来一起办，学 IDR/ADR）：每个带 [FG-ES-…] 或 [FG-GA-…] 的事项有一个只读时间线页，
// 参与者从邮件里的链接进去，能看整条线，也能写意见（意见会以邮件发给线上所有人）。
// 链接里放“编号.签名”：签名是 HMAC，别人猜不出别的事项的链接。密钥用 FRETGONE_MATTER_SECRET，没设就借用已有的 Gmail 客户端密钥；都没有就不生成链接。
import { createHmac, timingSafeEqual } from 'node:crypto';

const secret = () => process.env.FRETGONE_MATTER_SECRET?.trim() || process.env.GOOGLE_GMAIL_CLIENT_SECRET?.trim() || '';
const REF = /^[a-z0-9]{6,12}$/;

export function matterKey(ref) {
  const key = secret();
  if (!key || !REF.test(String(ref))) return '';
  return `${ref}.${createHmac('sha256', key).update(`matter:${ref}`).digest('hex').slice(0, 24)}`;
}

/** 校验链接里的“编号.签名”，返回编号；不对返回 null。 */
export function matterRefFromKey(key) {
  const [ref, sig] = String(key || '').split('.');
  if (!REF.test(ref || '') || !sig) return null;
  const expected = matterKey(ref).split('.')[1];
  if (!expected || expected.length !== sig.length) return null;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(sig)) ? ref : null;
}

export const matterUrl = (ref, base = 'https://fretgone.com') => {
  const key = matterKey(ref);
  return key ? `${base}/matter/${key}` : '';
};

/** 邮件里附一句话：有链接才附。 */
export const matterLine = (ref) => {
  const url = matterUrl(ref);
  return url ? `Everyone on this thread can follow it and add a comment here: ${url}` : '';
};

/** 时间线里显示的正文：去掉引用和签名，截断。 */
export function timelineText(body) {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l, i) => i > 0 && /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*Forwarded message|^From:\s.+@|^-- ?$|^Sent via AgentMail/i.test(l));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 1500);
}
