// 信里少填空（jimmy 2026-12-26：一封信要他填十一处）。代码能定的直接定，定不了的留给信框上面的小输入框。

import { fewer, shorten, shortenSubject } from "./letter-shorten";

const PACIFIC = "America/Los_Angeles";
const MONTHS = "January February March April May June July August September October November December".split(" ");

/** 太平洋时间的今天往后数几天；落在周末顺延到周一。 */
function dateAfter(now: Date, days: number, business = false): string {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: PACIFIC }).format(now).split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  const weekend = () => day.getUTCDay() === 0 || day.getUTCDay() === 6;
  const step = () => day.setUTCDate(day.getUTCDate() + 1);
  if (business) for (let left = days; left > 0; left--) { step(); while (weekend()) step(); }
  else day.setUTCDate(day.getUTCDate() + days);
  while (days > 0 && weekend()) step();
  return `${MONTHS[day.getUTCMonth()]} ${day.getUTCDate()}, ${day.getUTCFullYear()}`;
}

const TODAY = /^(?:insert )?(?:today['’]?s date|today|current date|date of (?:sending|this letter))$/i;
/** 写明了几天的期限：开头带 date，或结尾说是从今天起算。“开会后 14 天”这类从别的事起算的不认。 */
const DUE = /^(?:insert )?(?:a )?(date\b[\s,:–-]*)?(?:(?:about|approximately|at least|e\.?g\.?,?) )?(\d{1,3}) (business |working |calendar )?days?( (?:out|from (?:today(?:['’]s date)?|now|sending|the date of this letter)|after (?:today|sending|the date of this letter|this letter)))?$/i;

/** 期限和今天的方括号换成真日期。没写天数的 [date] 不动。 */
export const fillDates = (text: string, now = new Date()) => text.replace(/\[([^\]\n]*)\]/g, (whole, inner: string) => {
  const t = inner.trim();
  if (TODAY.test(t)) return dateAfter(now, 0);
  const due = DUE.exec(t);
  return due && (due[1] || due[4]) ? dateAfter(now, Number(due[2]), /business|working/i.test(due[3] ?? "")) : whole;
});

const HEADING = /^[ \t>*]*(?:to\b|dear\b|attn\b|attention\b)/i;
const ROLE = "(?:property manager|community manager|manager|board president|board|president|attorney|director|secretary|treasurer|neighbou?r)";
const DEAR = new RegExp(`\\bDear \\[(?:your |the )?(${ROLE})(?:['’]s)?(?: (?:full |last )?name)?\\]`, "i");
const HOA = "\\[(?:your |the )?(?:name of (?:the )?)?(?:HOA|association|community)(?:['’]s)?(?: name)?\\]";

/** 抬头和称呼里的名字空：“To the Board of Directors, [HOA name]”去掉后半截，“Dear [Manager name]”变“Dear Manager”。 */
function heading(line: string): string {
  if (!HEADING.test(line)) return line;
  return line
    .replace(DEAR, (_, role: string) => `Dear ${role.replace(/\b\w/g, (c) => c.toUpperCase())}`)
    .replace(new RegExp(`(\\b(?:board(?: of directors)?|directors|management|manager|president))(?:,| of| for)? (?:the )?${HOA}`, "i"), "$1")
    .replace(new RegExp(`${HOA} (?=board\\b)`, "i"), "");
}

const SIGN = /^[ \t>*]*(?:sincerely(?: yours)?|(?:best|kind|warm) regards|regards|best|respectfully(?: submitted)?|cordially|thank you|thanks)[,.]?[ \t]*(?:\[[^\]\n]*\])?[ \t*]*$|\[your (?:full )?name\]/i;
/** 整行只是电话、邮箱、日期的空。信从他自己邮箱发，这几行用不上。 */
const CONTACT = /^[ \t>*]*(?:(?:(?:your )?(?:phone(?: number)?|e-?mail(?: address)?|date|contact)[ \t]*:?[ \t]*)?\[(?:your |today['’]?s )?(?:phone|e-?mail|date\]|contact)[^\]\n]*\]?[ \t]*[|/,;·]?[ \t]*)+\**$/i;

/** 落款下面的电话、邮箱、日期空整行去掉。 */
function signOff(text: string): string {
  const lines = text.split("\n");
  const from = lines.findLastIndex((l) => SIGN.test(l));
  return from < 0 ? text : lines.filter((l, i) => i < from || !CONTACT.test(l)).join("\n");
}

/** 整行只是让他签名的空：邮件不用签，打印页自带签名行。 */
const SIGNATURE = /^[ \t>*]*\[(?:your |owner(?:['’]s)? )?signature\][ \t*]*$/i;
const GREETING = /^[ \t>*]*(?:to\b|dear\b|re\b|subject\b)/i;
const SENDER_CONTACT = /^[ \t>*]*\[(?:your )?(?:phone|e-?mail)[^\]\n]*\][ \t*]*$/i;

/** 信头里寄信人的电话邮箱行去掉；单独一行的 [Date] 是写信日期，填今天。 */
function header(text: string, now: Date): string {
  const lines = text.split("\n");
  const to = lines.findIndex((l) => GREETING.test(l));
  return lines.flatMap((l, i) => (i >= to ? [l] : SENDER_CONTACT.test(l) ? [] : [l.replace(/^([ \t]*(?:date:[ \t]*)?)\[date\](?=[ \t]*$)/i, (_, lead: string) => lead + dateAfter(now, 0))])).join("\n");
}

/** 进信框前代码能定的：日期、抬头称呼里的名字、信头和落款里用不上的行。 */
export const tidyBlanks = (letter: string, now = new Date()) => {
  const clean = header(signOff(fillDates(letter, now)), now).split("\n").filter((l) => !SIGNATURE.test(l)).map(heading).join("\n");
  return fewer(shorten(clean, (days, business) => dateAfter(now, days, business)), (body) => blanksIn("", body).map((x) => x.blank));
};

/** 标题：日期照填，单元地址不写；“答复期限”和正文一样按 14 天。 */
export const tidySubject = (subject: string, now = new Date()) => shortenSubject(fillDates(subject, now)).replace(/\bby \[(?:date|deadline)\]/gi, `by ${dateAfter(now, 14)}`);

// 只认写明是“他的”的空：光一个 [name]、[address] 常是别人的（出口把关换掉的也是这种），不拿他的填。
export const NAME_BLANK = /\[(?:your (?:full |printed )?|owner(?:['’]s)? (?:full |printed )?)name\]/gi;
/** “[Unit #]”“[Unit / address]”“Unit [unit number]”“[Your address]”。 */
export const UNIT_BLANK = /(?:\b(?:unit|lot)[ \t]*#?[ \t]*)?\[(?:your )?(?:unit|lot)(?![a-z])[^\]\n]*\]|\[(?:your (?:(?:property|street|home) )?address|(?:property|home) address|address ?(?:\/|or|and) ?unit)[^\]\n]*\]/gi;

/** 没说是哪个的空：每一处可能是不同的事（付款日和回复期限都写 [date]），一处一格。写明是谁、是什么的一格管到底。 */
const EACH = /^\[(?:date|amount|number|time|month|day|year|name|address|title|email|phone|_+)\]$/i;
const BLANK = /\[[^\]\n]*\]/g;
export type Blank = { key: string; blank: string; /** 格子上的提示：一处一格的带前后几个词。 */ label: string };

const words = (s: string) => s.replace(BLANK, "…").trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
const keys = (text: string, at: string) => {
  const seen: Record<string, number> = {};
  return [...text.matchAll(BLANK)].map((m) => {
    const b = m[0];
    if (!EACH.test(b)) return { key: b, blank: b, label: b.slice(1, -1) };
    seen[b] = (seen[b] ?? 0) + 1;
    const before = words(text.slice(0, m.index).split(/\n|[.!?;]\s/).pop()!).slice(-3);
    const after = words(text.slice(m.index + b.length).split(/\n|[.!?;](?:\s|$)/)[0]).slice(0, 2);
    return { key: `${at}${b}${seen[b]}`, blank: b, label: [...before, b, ...after].join(" ") };
  });
};

/** 标题里和正文同一处的空（同样写法、前一个词也一样，如 “Unit [number]”）共用正文那一格。 */
function titleKeys(title: string, body: string) {
  const near = (label: string, blank: string) => label.split(blank)[0].trim().split(/\s+/).pop();
  const inBody = keys(body, "");
  return keys(title, "title").map((x) => ({ ...x, key: inBody.find((y) => y.blank === x.blank && near(y.label, y.blank) === near(x.label, x.blank))?.key ?? x.key }));
}

/** 标题和正文里要给他几格。[FG-…] 是追踪编号，不是空。 */
export const blanksIn = (title: string, body: string): Blank[] => [...new Map([...keys(body, ""), ...titleKeys(title, body)].filter((x) => !/^\[FG-/.test(x.blank)).map((x) => [x.key, x])).values()];

/** 按格子里填的换上；没填的留着方括号。填标题时把正文也给进来。前面已经写了 “$”“Unit” 的，他再写一遍不重复。 */
export function fillBlankSlots(text: string, values: Record<string, string>, body?: string): string {
  const slots = body === undefined ? keys(text, "") : titleKeys(text, body);
  let i = 0;
  return text.replace(BLANK, (b, at: number) => {
    const v = values[slots[i++].key];
    if (!v) return b;
    const before = text.slice(0, at);
    if (before.endsWith("$")) return v.replace(/^\s*\$/, "");
    const unit = /\b(unit|lot)[ \t]*#?[ \t]*$/i.exec(before)?.[1];
    return unit ? v.replace(new RegExp(`^\\s*(?:${unit}\\b)?[ \\t]*#?[ \\t]*`, "i"), "") : v;
  });
}

/** 他自己说过的姓名、门牌单元填进信里。facts 来自 self-facts.ts，home 是“门牌, Unit 12”有哪样放哪样。只要单元号的空不放门牌。 */
export function fillHis(letter: string, facts: { name?: string; home?: string }): string {
  let out = letter;
  if (facts.name) out = out.replace(NAME_BLANK, () => facts.name!);
  const unit = /\b(?:Unit|Lot) [\w-]+$/.exec(facts.home ?? "")?.[0];
  if (facts.home) out = out.replace(UNIT_BLANK, (blank) => (/address/i.test(blank) ? facts.home! : unit ?? blank));
  return out;
}
