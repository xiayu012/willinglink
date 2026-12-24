// 邮件线上的标签（升级接力 FG-ES、邀请计数 FG-GA）。单独放一个文件：网页（浏览器端）也要用，不能带进 node:crypto。
const random = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const newEscalationRef = random;
// 收信的是小区以外的人（施工方、县里、保险代理）：信里没有我们（jimmy 2026-12-10：不抄送、不报名字）。业主寄出后另发一封只给我们的“寄了”，
// 那封带固定开头的编号，到期那封换一种写法。
export const OUTSIDE_PREFIX = 'x0x';
export const newOutsideRef = () => `${OUTSIDE_PREFIX}${random().slice(0, 6)}`;
export const escalationTag = (ref) => `[FG-ES-${ref}]`;
export const newGroupRef = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const groupTag = (ref) => `[FG-GA-${ref}]`;

// 信里写明的答复日期（“please reply by January 7”）：网页（发信按钮下的说明）和收信程序（到期日）用同一个算法。
// 只认和“请/答复”同一句里的 by 某月某日，且离寄出 3 到 60 天；认不出回 ''，照旧 14 天。
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const REPLY_BY = new RegExp(`\\b(?:please|reply|respond|answer|let me know)\\b[^.!?\\n]{0,160}?\\bby\\s+(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\\s+)?(${MONTHS.join('|')})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`, 'ig');
export function replyBy(text, today) {
  const from = Date.parse(`${today}T00:00:00Z`);
  for (const [, month, day, year] of String(text || '').matchAll(REPLY_BY)) {
    const at = (y) => Date.UTC(y, MONTHS.indexOf(month.toLowerCase()), Number(day));
    let when = at(Number(year) || new Date(from).getUTCFullYear());
    if (!year && when < from) when = at(new Date(from).getUTCFullYear() + 1);
    const days = Math.round((when - from) / 864e5);
    if (days >= 3 && days <= 60 && new Date(when).getUTCDate() === Number(day)) return new Date(when).toISOString().slice(0, 10);
  }
  return '';
}
