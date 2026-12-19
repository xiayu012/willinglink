// 信里的日期：2026-12-31 读起来像系统，改成 December 31, 2026（2026-12-17 抽检信件措辞时统一）。
/** 整封信里的 2026-12-31 都换成 December 31, 2026（功能名单统一过这一道，见 features/types.ts 的 withPlainDates）。 */
export const humanDates = (text) => String(text).replace(/\b20\d\d-\d\d-\d\d\b(?![\w-])/g, (d) => human(d));
export const human = (ymd) => {
  const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(ymd || '');
  return new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
};
