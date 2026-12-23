// 华盛顿州 64.90 章的适用范围（2026-12-23，r/HOA bunkv9：2007 年登记的八户小区，开发商一直不交权，信里却直接引 64.90.415）。
// RCW 64.90.360(2)（读自 app.leg.wa.gov）：2028 年 1 月 1 日以前，这一章只管 2018 年 7 月 1 日当天或以后设立的小区，和更早设立、改了文件自愿归它管的小区。
// RCW 64.90.365(1)：更早的小区只有下面 OLDER 这几条也适用。
// 信里单引其余条文、又没说明范围的，在那一段后面补一句。各封信各写各的，所以在功能名单统一过一道（features/types.ts 的 withPlainDates）。
const OLDER = /^64\.90\.(?:010|370|405\(1\)\([bc]\)|445|480\(10\)|502|513|525|545|580)(?![\d])/;
/** 信里已经交代了范围：写了“如果归 64.90 管”、写了日期，或者同时引了管老小区的那一章。 */
const TOLD = /governed by (?:the Washington Uniform|(?:RCW )?chapter 64\.90)|\bif chapter 64\.90|whichever (?:governs|covers)|not yet reach every older|July 1, 2018|64\.3[248]\.\d/i;
export const WA_SCOPE = 'Chapter 64.90 RCW covers communities created on or after July 1, 2018, and older ones that chose it in their documents. It reaches the rest on January 1, 2028; until then an older community follows its earlier law and its own documents.';

/** @param {string} text */
export function withWashingtonScope(text) {
  const body = String(text);
  if (!body.includes('64.90.') || TOLD.test(body)) return body;
  const lines = body.split('\n');
  const at = lines.findIndex((l) => (l.match(/64\.90\.\d{3}(?:\(\w+\))*/g) || []).some((c) => !OLDER.test(c)));
  if (at < 0) return body;
  lines[at] = `${lines[at].trimEnd()}${/[.!?)"”]$/.test(lines[at].trimEnd()) ? '' : '.'} ${WA_SCOPE}`;
  return lines.join('\n');
}
