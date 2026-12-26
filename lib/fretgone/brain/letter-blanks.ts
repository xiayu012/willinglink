// 信里少填空（jimmy 2026-12-26：一封信要他填十一处）。代码能定的直接定，定不了的留给信框上面的小输入框。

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

/** 进信框前代码能定的：日期、抬头称呼里的名字、落款里用不上的行。 */
export const tidyBlanks = (letter: string, now = new Date()) => signOff(fillDates(letter, now)).split("\n").map(heading).join("\n");

// 只认写明是“他的”的空：光一个 [name]、[address] 常是别人的（出口把关换掉的也是这种），不拿他的填。
export const NAME_BLANK = /\[(?:your (?:full |printed )?|owner(?:['’]s)? (?:full |printed )?)name\]/gi;
/** “[Unit #]”“[Unit / address]”“Unit [unit number]”“[Your address]”。 */
export const UNIT_BLANK = /(?:\b(?:unit|lot)[ \t]*#?[ \t]*)?\[(?:your )?(?:unit|lot)(?![a-z])[^\]\n]*\]|\[(?:your (?:(?:property|street|home) )?address|(?:property|home) address|address ?(?:\/|or|and) ?unit)[^\]\n]*\]/gi;

/** 没说是哪个的空：每一处可能是不同的事（付款日和回复期限都写 [date]），一处一格。写明是谁、是什么的一格管到底。 */
const EACH = /^\[(?:date|amount|number|time|month|day|year|name|address|title|email|phone)\]$/i;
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

/** 标题和正文里要给他几格。[FG-…] 是追踪编号，不是空。 */
export const blanksIn = (title: string, body: string): Blank[] => [...new Map([...keys(title, "title"), ...keys(body, "")].filter((x) => !/^\[FG-/.test(x.blank)).map((x) => [x.key, x])).values()];

/** 按格子里填的换上；没填的留着方括号。at 是标题时传 "title"。 */
export function fillBlankSlots(text: string, values: Record<string, string>, at: "title" | "" = ""): string {
  const slots = keys(text, at);
  let i = 0;
  return text.replace(BLANK, (b) => values[slots[i++].key] || b);
}

/** 他自己说过的姓名、门牌单元填进信里。facts 来自 self-facts.ts，home 是“门牌, Unit 12”有哪样放哪样。只要单元号的空不放门牌。 */
export function fillHis(letter: string, facts: { name?: string; home?: string }): string {
  let out = letter;
  if (facts.name) out = out.replace(NAME_BLANK, () => facts.name!);
  const unit = /\b(?:Unit|Lot) [\w-]+$/.exec(facts.home ?? "")?.[0];
  if (facts.home) out = out.replace(UNIT_BLANK, (blank) => (/address/i.test(blank) ? facts.home! : unit ?? blank));
  return out;
}
