// 信里少填空（jimmy 2026-12-26：一封信要他填十一处）。代码能定的直接定，定不了的留给信框上面的小输入框。

import { askDates, fewer, shorten, shortenSubject } from "./letter-shorten";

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
/** 写明了几天（几小时）的期限：开头带 date，或结尾说是从今天起算。“开会后 14 天”这类从别的事起算的不认。 */
const DUE = /^(?:insert )?(?:a )?(date\b[\s,:–-]*)?(?:(?:about|approximately|at least|within|e\.?g\.?,?) )?(\d{1,3}) (business |working |calendar )?(days?|hours?)( (?:out|from (?:when|the day|the date) (?:you )?(?:send|sent|mail)\w*(?: (?:this|it))?(?: letter)?|from (?:today(?:['’]s date)?|now|sending|the date of this letter)|after (?:today|sending|the date of this letter|this letter)))?$/i;

/** 期限和今天的方括号换成真日期。没写天数的 [date] 不动。 */
export const fillDates = (text: string, now = new Date()) => text.replace(/\[([^\]\n]*)\]/g, (whole, inner: string) => {
  const t = inner.trim();
  if (TODAY.test(t)) return dateAfter(now, 0);
  const due = DUE.exec(t);
  if (!due || !(due[1] || due[5])) return whole;
  const days = /^h/i.test(due[4]) ? Math.ceil(Number(due[2]) / 24) : Number(due[2]);
  return dateAfter(now, days, /business|working/i.test(due[3] ?? ""));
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

/** 聊天那条路只填写信的日子：写明是今天的、写明从今天起几天的，和单独一行的 [Date]。别的一个字不动。 */
export const dated = (letter: string, now = new Date()) => fillDates(letter, now).replace(/^([ \t]*(?:date:[ \t]*)?)\[date\](?=[ \t]*$)/gim, (_, lead: string) => lead + dateAfter(now, 0));

/** 进信框前代码能定的：日期、抬头称呼里的名字、信头和落款里用不上的行。 */
/** 回信、到期那几步的话直接寄到邮箱，没有信框替他填：要对方答复的日子在这里填上。 */
export const fillAsks = (text: string, now = new Date()) => askDates(fillDates(text, now), (days, business) => dateAfter(now, days, business), now);

export const tidyBlanks = (letter: string, now = new Date()) => {
  const clean = header(signOff(fillDates(letter, now)), now).split("\n").filter((l) => !SIGNATURE.test(l)).map(heading).join("\n");
  return fewer(shorten(clean, (days, business) => dateAfter(now, days, business), now), (body) => blanksIn("", body).map((x) => x.blank));
};

/** 标题：日期照填，单元地址不写；“答复期限”和正文一样按 14 天。 */
/** 整个方括号是写给他或律师看的一句话（“[Counsel to confirm: …]”）：不是空，是还没人认过的承诺。 */
const NOTE = /[ \t]*\[(?:(?:counsel|attorney|lawyer|board|manager)(?: to)? (?:confirm|check|review|verify)|(?:drafting )?note(?: to \w+)?|(?:confirm|verify|check) (?:with counsel|before sending))\b[^\[\]:]*:((?:[^\[\]]|\[[^\[\]]*\])*)\]/gi;

/** 把这种话从信里拿出来，交给页面和邮件列在“请核对”里。整行只剩它就删行。 */
export function takeNotes(letter: string): { body: string; notes: string[] } {
  const notes: string[] = [];
  const body = letter.replace(NOTE, (whole) => {
    notes.push(whole.trim().slice(1, -1).replace(/\s+/g, " "));
    return "\u0002";
  })
    // 拿走的是句子中间的一截（后面还接着小写的字）：整句一起拿走。2026-12-27 线上剩下半句 “I do not a notice like that before the fine”。
    .replace(/[^.!?\n\u0002]*\u0002(?=[ \t]+[a-z])[^.!?\n]*[.!?]?/g, "").split("\n").filter((l) => !l.includes("\u0002") || l.replace(/\u0002|[\s\d.)•*-]/g, "")).join("\n").replace(/\u0002/g, "");
  return { body, notes };
}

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
    // [Your name] 和 [your name]、[Role] 和 [your role] 是同一格。
    if (!EACH.test(b)) return { key: b.toLowerCase().replace(/^\[your /, "["), blank: b, label: b.slice(1, -1) };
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

const MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const FULL_DATE = /\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}), (\d{4})\b/g;
/** 说的是还没到的事。 */
const COMING = /\b(?:hearing|scheduled|set for|deadline|due|trial|court date|will|upcoming)\b/i;
const HAPPENED = /\b(?:was held|were held|took place|held (?:a|the) hearing|decided|denied|imposed|ruled|voted|adopted)\b/i;
/** 年份写错一年：年底说“1 月 12 号听证”，信里写成了今年的 1 月 12 号（2026-12-26 线上）。
 *  只在这一种情况改：说的是还没到的事，写的那天过去了十个月以上，而明年的同一天在三个月以内；他自己说过那个年份的不动。 */
export function rightYear(letter: string, said: string, today = new Date()): string {
  const day = 86_400_000, now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return letter.split("\n").map((line) => line.replace(FULL_DATE, (whole, m: string, d: string, y: string, at: number) => {
    const month = MONTH_NAMES.indexOf(m.toLowerCase()), then = Date.UTC(+y, month, +d), next = Date.UTC(+y + 1, month, +d);
    const around = line.slice(Math.max(0, at - 110), at + whole.length + 40);
    if (now - then < 300 * day || next < now || next - now > 92 * day || !COMING.test(around) || HAPPENED.test(around) || said.includes(y)) return whole;
    return `${m} ${d}, ${+y + 1}`;
  })).join("\n");
}
