// 读业主发出的信、拼"用邮箱发出"的链接。单独放一个文件：网页（浏览器端）也要用，不能带进 node:crypto
// （escalation.mjs 会带进来。2026-12-23 PR 1111 就因此构建失败，scripts/client-bundle.test.mjs 从此守着）。
import { stripForward } from './fine-dispute.mjs';

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

/** 主题里去掉前缀（Fwd/Re）和标签，剩下的是业主写的主题。 */
export const cleanSubject = (subject) => stripForward(String(subject || '')).replace(/\[FG-ES-([a-z0-9]{6,12})\]/i, '').replace(/\s+/g, ' ').trim().slice(0, 140);

export const stripQuoted = (body) => {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l) => /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*Forwarded message|^From:\s.+@/i.test(l) && lines.indexOf(l) > 3);
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim();
};

/** 业主发出的第一封信：收信人（去掉发件人和我们）、主题、正文。 */
export function parseSentLetter({ subject, body, sender, recipients = /** @type {string[]} */ ([]), mailbox = 'contact@fretgone.com' }) {
  const own = new Set([String(sender || '').toLowerCase(), String(mailbox).toLowerCase()]);
  const fromHeaders = recipients.flatMap((r) => String(r).match(EMAIL) || []).map((x) => x.toLowerCase());
  const fromForward = (String(body || '').match(/^\s*To:\s*(.+)$/im)?.[1]?.match(EMAIL) || []).map((x) => x.toLowerCase());
  const to = [...new Set([...fromHeaders, ...fromForward].filter((x) => !own.has(x)))].slice(0, 6);
  return { to, subject: cleanSubject(subject), letter: stripQuoted(body).slice(0, 6000) };
}

export function mailtoHref({ to = /** @type {string[]} */ ([]), cc = 'contact@fretgone.com', subject, body }) {
  return `mailto:${to.join(',')}?cc=${encodeURIComponent(cc)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
