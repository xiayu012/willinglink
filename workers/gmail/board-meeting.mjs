// 发起人抄送 contact@ 的会议邮件 → 安排线上董事会会议（jimmy 2026-12-08：网页上只放草稿）。
// 只做解析；建会议和发通知复用网站的确认接口，保证与网页流程同一套逻辑。

const REF = /\[FG-BM-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]/i;
const TIME = /Meeting time:\s*(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})\s*(AM|PM)?\s*([A-Za-z]+\/[A-Za-z_\/]+)?/i;

export function meetingReference(subject) {
  return REF.exec(String(subject || ''))?.[1]?.toLowerCase() || null;
}

/** 把"某时区的墙上时间"换成 UTC。 */
export function zonedToUtc(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(guess)).map(p => [p.type, p.value]));
  const asZone = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
  return new Date(guess - (asZone - guess));
}

export function parseMeetingTime(body) {
  const m = TIME.exec(String(body || ''));
  if (!m) return null;
  let hour = Number(m[4]);
  const ampm = m[6]?.toUpperCase();
  if (ampm === 'PM' && hour < 12) hour += 12;
  if (ampm === 'AM' && hour === 12) hour = 0;
  const tz = m[7] || 'America/Los_Angeles';
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { return null; }
  const at = zonedToUtc(+m[1], +m[2], +m[3], hour, +m[5], tz);
  return Number.isNaN(at.getTime()) ? null : { at, tz };
}

export function meetingDirectors(sender, addresses, mailbox) {
  const own = String(mailbox).toLowerCase();
  const out = [];
  for (const a of [sender, ...addresses]) {
    const e = String(a || '').trim().toLowerCase();
    if (e && e !== own && !out.includes(e)) out.push(e);
  }
  return out;
}
