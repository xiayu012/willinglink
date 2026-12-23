// 信里的日期：2026-12-31 读起来像系统，改成 December 31, 2026（2026-12-17 抽检信件措辞时统一）。
// 写信函数都写成 "on ${用户填的时间}"，用户却常填“2019”“March 2023”“last week”（2026-12-19 实跑出过 "approved this in writing on 2019"）。
const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)';
const END = '(?=[.,;:)]|$| (?:and|but|from|by|into|without|with|that|to)\\b)';
const ON_FIXES = [
  [new RegExp(` on ((?:early |mid-?|late )?(?:${MONTH},? )?(?:19|20)\\d\\d|(?:early |mid-?|late )?${MONTH}|(?:the )?(?:spring|summer|fall|winter)(?: of)?(?: \\d{4})?)${END}`, 'gim'), ' in $1'],
  [/ on ((?:on|in|about|around|last|over|more than) )/gi, (_, w) => ` ${w.toLowerCase()}`],
  [/ on ((?:\d+|a|an|one|two|three|four|five|six|several|a few) (?:days?|weeks?|months?|years?) ago)\b/gi, (_, w) => ` ${w.toLowerCase()}`],
];
// 信里已经写了 since / parking space，业主填的又带一个（“since March”“space 12”），就成了 since since（2026-12-21 逐封读模板时发现）。只收一定是手误的这些词。
const TWICE = /\b(until|since|for|on|at|in|from|by|about|dated|before|after|space|is that|because) \1\b/gi;
/** 整封信里的日期：2026-12-31 换成 December 31, 2026，“on 2019”换成“in 2019”（功能名单统一过这一道，见 features/types.ts 的 withPlainDates）。 */
export const humanDates = (text) => plainDates(String(text).replace(TWICE, '$1'));
const plainDates = (text) => ON_FIXES.reduce((t, [re, to]) => t.replace(re, /** @type {string} */ (to)), String(text).replace(/\b20\d\d-\d\d-\d\d\b(?![\w-])/g, (d) => human(d)));
export const human = (ymd) => {
  const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(ymd || '');
  return new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
};

// 金额和称呼（2026-12-21 线上抽查）：董事说“每月 $180”，AI 填了 "$180 each"，原来只认纯数字，整个金额就从催缴信里悄悄消失。
// “150 dollars a month” 不写成 “$150 dollars a month”（2026-12-23 线上实测）。
// 以数字开头的照原话留下；"about 6k"、"6k" 这类含糊的仍然当没填。
/** @param {unknown} x */
export const amountText = (x) => {
  const s = String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
  const m = s.match(/^\$?\s?(\d[\d,]*(?:\.\d+)?)(?![\w.])(.*)$/);
  return m && Number(m[1].replace(/,/g, '')) > 0 ? `$${m[1]}${m[2].replace(/^\s*dollars?\b/i, '')}` : '';
};
/** 收信的是一家人（the Changs）时，"Dear the Changs" 不通。 @param {string} who */
export const greeting = (who) => (/^the /i.test(who) ? `To the ${who.slice(4)},` : `Dear ${who},`);

/**
 * 我们自己发出去的邮件里的日期（2026-12-21 逐封读信时发现：跟进邮件和跟进信写的是 2026-12-23，像机器写的）。
 * 教人怎么回信的例子（SENT 2026-12-10）和网址里的日期不动，改了程序就读不懂了。
 * @param {unknown} text
 */
export const mailDates = (text) => String(text ?? '').replace(/(?<!\b(?:SENT|HEARING|MEETING|DEADLINE)\s)(?<![\w=/&.?-])20\d\d-\d\d-\d\d\b(?![\w/-])/g, (d) => human(d));

/** 时间前面要不要加 on：“今早”“昨晚”“上周”这类照原话写，不加（2026-12-22 印出过 “on this morning”）。 */
export const onWhen = (x) => {
  const s = String(x || '').trim().replace(/[.\s]+$/, '').replace(/^on /i, '');
  return !s ? '' : /^(this|last|yesterday|today|tonight|since|earlier|recently|a |several|in |over |during )/i.test(s) ? ` ${s[0].toLowerCase()}${s.slice(1)}` : ` on ${s}`;
};
