// 少填空第二轮（2026-12-26：线上 11 封真信平均还剩 6 格多，目标 3 格以内）。
// 能改成不带空的说法就改掉，只动认得准的几种写法；认不准的原样留给他填。

const BLANK = /\[[^\]\n]*\]/g;
const cap = (s: string) => s.replace(/(^|[.!?]["”’)]?[ \t]+|\n[ \t]*(?:\d+\.[ \t]+|[-•][ \t]+)?)\u0001([a-z])/g, (_, lead: string, c: string) => lead + c.toUpperCase()).replace(/\u0001/g, "");

/** “[Management company, if any]”“[account number, if known]”：没有就不用写。连同前面的 and、account 一起拿掉，整行只剩它就删行。 */
const OPTIONAL = /(?:,?[ \t]+(?:and|or)[ \t]+|,[ \t]*)?(?:[ \t]+(?:under|with))?[ \t]*(?:\b(?:account|case|file|reference|recording|instrument|invoice|confirmation|policy)(?:[ \t]+(?:no\.?|number|#))?[ \t]*)?\[[^\]\n]*\b(?:if any|if known|if applicable|optional)\b[^\]\n]*\]/gi;

/** 说事实的日期：“On [date], I emailed”“the notice dated [date]”“served on [date]”“since [date]”“your letter of [date]”。 */
// 要对方答复、开会这类还没发生的日子不算。
const FACT = "\\[(?![^\\]\\n]*\\b(?:days?|deadline|answer|reply|response|respond|meeting|hearing)\\b)(?:(?:payment|notice|letter|invoice|filing) )?dates?(?![a-z])[^\\]\\n]*\\]";
const OPENING = new RegExp(`\\b(?:On(?: or about)?|Since) ${FACT},[ \\t]*`, "g");
const PHRASE = new RegExp(`(?:,?[ \\t]+dated|(?<!\\b(?:will|shall)\\b[^.!?\\n]{0,60})[ \\t]+on(?: or about)?|[ \\t]+since|[ \\t]+as of|,[ \\t]+received|(?<=\\b(?:letter|notice|email|invoice|statement|message))[ \\t]+of) ${FACT}`, "gi");

/** 说他自己要做什么、或法院的期限：不能由代码定日子。 */
const MINE_OR_COURT = /\bI(?:['’]m| am| will|['’]ll| can| intend| plan| must| have to)\b|\b(?:court|summons|complaint|lawsuit|judge|hearing)\b/i;

/** 要对方答复的期限没写天数，按 14 天。 */
const ASKS = /\b(?:please|whether|will|must|need|respond|response|reply|answer|confirm|send|provide|pay|complete)\b/i;
const BY_DATE = /\bby \[(?:(?:answer-by|response|reply|deadline) )?(?:date|deadline)\]/gi;
/** 照抄对方文书上的日子：不用他填进信里。 */
const FROM_PAPERS = /\bby \[[^\]\n]*\bfrom the (?:papers|summons|notice|letter)\]/gi;
/** 协会自己账上有的编号、登记县，不用他去找：整半句拿掉。 */
const THEIRS: [RegExp, string][] = [
  [/,?[ \t]+recorded (?:at|in) \[county[^\]\n]*\](?:[ \t]+County)?/gi, ""],
  [/,?[ \t]+(?:(?:under|with|as) )?(?:recording|instrument|reception)[ \t]+(?:number|no\.?|#)[ \t]*\[[^\]\n]*\]/gi, ""],
  [/,?[ \t]+(?:(?:under|for) )?account(?:[ \t]+(?:number|no\.?|#))?[ \t]*\[(?:number|account(?: number)?|#)\]/gi, ""],
  // 查阅的地点和时间合成一格。
  [/\bat \[place[^\]\n]*\](?:,?[ \t]+(?:on \[date\][ \t]+)?(?:(?:at|during business hours:?)[ \t]+)\[(?:date and )?time[^\]\n]*\])(?:,?[ \t]+or[ \t]+\[date and time \d\])?/gi, "at [place and time]"],
  // 收费多少只有董事会知道：改成复印前告诉对方。
  [/(?<=^|[.!?:][ \t])[^.!?:\n]*\[(?:rate\b[^\]\n]*|\d+ cents)\][^.!?\n]*[.!?](?:[ \t]+We will (?:tell|give) you the total[^.!?\n]*[.!?])?/gim, "We will tell you the copying cost before we copy anything."],
  // 回给来函的人：邮箱就是他来信的那个，时段就是他要的那段。
  [/(\bcopies\b[^.!?\n]*?) to \[(?:your )?e-?mail(?: address)?\]/gi, "$1 to you by email"],
  [/\b(your (?:written )?request\b[^.!?\n]*?\b(?:covering|for)) \[period\]/gi, "$1 the period you asked about"],
  [/\[(?:role|title)\b[^\]\n]*\], on behalf/gi, "On behalf"],
  // 只有整行是空的 To:/From:/Date: 行。
  [/^[ \t>*]*(?:to|from|date|date sent)\*{0,2}[ \t]*:(?:[ \t,;*]|\band\b|\[(?:[^\[\]\n]|\[[^\[\]\n]*\])*\])*(?:\n|$)/gim, ""],
];

/** “[choose one]”这类是给他看的话，不是空。 */
const NOTE = /[ \t]*\[(?:choose|pick|select|delete|circle|check) (?:one|as needed)[^\]\n]*\]/gi;
/** 列表里一行一个“[e.g., …]”：留一行。 */
function oneExample(text: string): string {
  const example = /^[ \t]*(?:\d+[.)]|[-•])[ \t]*\[[^\]\n]*\be\.g\.[^\]\n]*\][.;]?[ \t]*$/i;
  return text.split("\n").filter((l, i, all) => !(example.test(l) && example.test(all[i - 1] ?? ""))
    && !(example.test(l) && example.test(all[i - 2] ?? "") && example.test(all[i - 1] ?? ""))).join("\n");
}
const WITHIN = /\b(within )\[(?:number|#|x|insert number)\]((?: business| calendar)? days)\b/gi;
/** “[14] days”本来就是个数。 */
const NUMBERED = /\[(\d{1,3})\](?=[ -](?:business |calendar |working )?(?:days?|hours?)\b)/gi;
const RANGE = /\[(?:date,? )?(?:about |approximately )?\d{1,3}\s*[–-]\s*(\d{1,3}) (business )?days?( out| from (?:today|now))?\]/gi;

/** 他没说过门牌、单元号（说过的 brain.ts 已经填上了）：信里写 my home、my unit，落款那处才留格子。 */
const HOME = "\\[(?:your )?(?:(?:property|home|street) )?address(?:,? (?:and |or )?unit(?: number)?)?\\]";
const UNIT = "\\[(?:your )?unit(?: number| #)?\\]";
// 整行是“Property: [address]”这类栏目：没有地址就整行不要。
const PLACE_FIELD = new RegExp(`^[ \\t>*]*(?:property|property address|address|home|unit|lot)\\*{0,2}[ \\t]*[:#][ \\t*]*(?:(?:unit|lot)[ \\t]*#?[ \\t]*)?(?:${HOME}|${UNIT})[ \\t*.]*$`, "i");
// 这一句说的可能是别人家：不能写成 my home。
const OTHERS = /\bneighbou?r|\banother\b|\bother (?:owner|unit|home|resident)|\b(?:their|his|her)\b|violat|next door/i;
const placeIn = (s: string) => {
  const theirs = OTHERS.test(s) || !/\b(?:I|I['’]m|my|we|our|me)\b/.test(s) && !/\[your /i.test(s);
  // “Owner: [Your full name], [Your address]”这种抬头栏：名字后面不接 my home（2026-12-27 斧头案信头写成“[Your full name], my home”）。
  if (/^[ \t>*]*(?:owner|homeowner|member|from|name)\*{0,2}[ \t]*:/i.test(s)) s = s.replace(new RegExp(`,[ \\t]*(?:${HOME}|${UNIT})`, "gi"), "");
  // “I am an owner at [address]”：at 这半截没用，去掉。
  let out = s.replace(new RegExp(`(\\b(?:an?|one of the) (?:\\w+ )?(?:owner|homeowner|resident|member))[ \\t]+(?:at|of|residing at)[ \\t]+(?:${HOME}|${UNIT})`, "gi"), "$1");
  if (theirs) return out.replace(new RegExp(`,?[ \\t]+(?:located |residing )?(?:at|of|on|for)[ \\t]+(?:(?:unit|lot)[ \\t]*#?[ \\t]*)?(?:${HOME})`, "gi"), "");
  return out
    .replace(new RegExp(`\\bthe (?:property|home|house|unit) (?:located )?at (?:${HOME}|${UNIT})`, "gi"), "my home")
    .replace(new RegExp(HOME, "gi"), "\u0001my home")
    .replace(new RegExp(`(?:\\bunit )?${UNIT}`, "gi"), "\u0001my unit");
};
const myPlace = (line: string) => line.split(/(?<=[.!?][ \t])/).map(placeIn).join("");

const CLOSING = /^([ \t>*]*(?:sincerely(?: yours)?|(?:best|kind|warm) regards|regards|best|respectfully(?: submitted)?|cordially|thank you|thanks),)[ \t]+(\S.{0,60})$/i;
const NOBODY = /^[ \t*]*(?:(?:a|an|the|your) )?(?:(?:concerned|home|unit|property) )?(?:owner|homeowner|resident|member|neighbou?r)(?: (?:in|of) (?:the )?(?:community|association))?[ \t.*]*$/i;
const OFFICE = /^[ \t*]*(?:(?:board )?(?:president|vice president|secretary|treasurer|director|member|chair(?:person)?)|property manager)\b[^\n]{0,40}$/i;
const SIGN_HERE = "[Your name and unit]";
/** 落款处没有签名的地方就给一行；只写了“Owner”的换掉，职务留着、上面加名字。 */
function placeToSign(text: string): string {
  const lines = text.split("\n").flatMap((l) => { const m = CLOSING.exec(l); return m ? [m[1], m[2]] : [l]; });
  const word = lines.findLastIndex((l) => SIGN_WORDS.test(l));
  if (word < 0) {
    // 没有落款语：有称呼、结尾又是整句话的信才补。
    const end = lines.findLast((l) => l.trim()) ?? "";
    return lines.some((l) => /^[ \t>*]*(?:dear|hi|hello)\b/i.test(l)) && /[.!?]$/.test(end.trim()) && !end.includes("[") && !/thank/i.test(end) ? `${text.trimEnd()}\n\n${SIGN_HERE}` : text;
  }
  const after = lines.slice(word + 1);
  // 后面什么都没有的 “Thanks,” 常是正文末句，不动。
  if (/thank/i.test(lines[word]) && !after.some((l) => l.trim())) return lines.join("\n");
  const named = after.some((l) => l.trim() && !NOBODY.test(l) && !OFFICE.test(l));
  if (named) return lines.join("\n");
  const office = after.findIndex((l) => OFFICE.test(l));
  if (office >= 0) after.splice(office, 0, "[Your name]");
  const rest = after.filter((l) => !NOBODY.test(l));
  if (office < 0) rest.splice(0, rest.length, SIGN_HERE);
  return [...lines.slice(0, word + 1), ...(lines[word + 1]?.trim() === "" ? [""] : []), ...rest.filter((l, i) => l.trim() || i)].join("\n");
}

const SIGN_WORDS = /^[ \t>*]*(?:sincerely(?: yours)?|(?:best|kind|warm) regards|regards|best|respectfully(?: submitted)?|cordially|thank you|thanks)[,.]?[ \t*]*$/i;
const SIG_BLANK = /^\[(?:your |owner(?:['’]s)? )?(?:full |printed )?(?:name|role|unit|apartment|lot|(?:property |mailing |home )?address|phone|e-?mail|date|title|contact)\b[^\]\n]*\]$/i;
const NAMED = /\[(?:your |owner(?:['’]s)? )?(?:full |printed )?name\b/i;
/** 整行只有姓名、单元、地址这类空。 */
export const sigLine = (line: string) => {
  const blanks = line.match(BLANK);
  return Boolean(blanks?.every((b) => SIG_BLANK.test(b))) && !line.replace(BLANK, "").replace(/\bunit\b|[\s,;|/·#*>-]/gi, "");
};
/** 落款从哪一行起：落款语那行；没有就是末尾连着的空行和落款空。 */
function signedFrom(lines: string[]): number {
  const word = lines.findLastIndex((l) => SIGN_WORDS.test(l));
  if (word >= 0) return word + 1;
  let from = lines.length;
  while (from > 0 && (!lines[from - 1].trim() || sigLine(lines[from - 1]) || /\[your name\]/i.test(lines[from - 1]))) from--;
  return from;
}
/** 落款合并成一格，页面记在浏览器里。 */
function oneSignature(lines: string[], from: number): string[] {
  const mine = lines.map((l, i) => i >= from && sigLine(l));
  const named = lines.filter((l, i) => mine[i] && NAMED.test(l));
  // 只有一个姓名空的不用合并。
  const blanks = lines.flatMap((l, i) => (mine[i] ? l.match(BLANK) ?? [] : []));
  if (blanks.length < 2 && !/[,/]| and /.test(blanks[0] ?? "")) return lines;
  // 单元号已经写在落款里（代码填过的），就不再合成“姓名和单元”。
  if (!named.length || lines.some((l, i) => i >= from && /\b(?:unit|lot)[ \t]+#?\d/i.test(l))) return lines;
  const box = lines.some((l, i) => mine[i] && /\[(?:your )?(?:title|role)\b/i.test(l)) ? "[Your name and title]" : "[Your name and unit]";
  const first = mine.indexOf(true);
  return lines.flatMap((l, i) => (i === first ? [box] : mine[i] ? [] : [l]));
}

const CC = /^[ \t>*]*cc[ \t]*:(?:[ \t,;]|\band\b|\[[^\]\n]*\])*$/i;

const PAID_OFF = /\bpaid (?:it |them )?(?:all )?off\b|\bpaid off\b|\bpaid (?:it |everything |all |the (?:balance|whole)[^.\n]{0,40})?in full\b|付清|还清/i;
const PLAN = /payment plan|installment|per month|a month\b|monthly|分期/i;

/** 要看他原话才能定的几样（brain.ts 出回话时做）。said 只放他自己打的字。 */
export function fromSaid(letter: string, said: string): string {
  let text = letter;
  // “[period, e.g. the last two years]”：他说过这个数，就用例子里的写法。
  const low = said.toLowerCase();
  text = text.replace(/\[[^\[\]\n]*\be\.g\.,? ((?:the )?(?:last |past )?(\w+ (?:days?|weeks?|months?|years?)))\]/gi, (whole, phrase: string, span: string) => (low.includes(span.toLowerCase()) ? phrase : whole));
  // 同一段时间别处只写 [period] 的，跟着填上。
  const span = /\b((?:the )?(?:last|past) \w+ (?:days?|weeks?|months?|years?))\b/i.exec(text)?.[1];
  if (span && low.includes(span.replace(/^(?:the )?(?:last|past) /i, "").toLowerCase())) text = text.replace(/\[period\]/gi, span);
  // 他明说付清了、问的是余额归零。
  if (PAID_OFF.test(said)) text = text
    .replace(/\b(balance (?:is|of|shows|at)) \$?\[(?:amount|balance)\]/gi, "$1 zero")
    .replace(/\bI paid \$?\[amount\](?: by \[(?:payment )?method\])?, which paid\b/gi, "I paid");
  // 他没说要分期，就不替他提。
  if (!PLAN.test(said)) text = text
    .replace(/[ \t]*\bI can pay \$?\[[^\n]*?per month[^.!?\n]*[.!?](?:[^.!?\n]*\bthis (?:payment )?plan\b[^.!?\n]*[.!?])?/gi, "")
    .replace(/[ \t]+and ask for a payment plan\b/gi, "")
    .replace(/\n{3,}/g, "\n\n");
  return text;
}

const MONTH_DAY = /\b(January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+(\d{1,2})(?:st|nd|rd|th)?)?\b/g;
const MONTH = "January February March April May June July August September October November December".split(" ");
/** 要对方几天内答：平常 14 天。同一句里说的那件事来得更早，就提前两天要到，不然答复没用
 * （2026-12-26 走一遍时看到：“请在 1 月 11 日前告诉我 1 月 1 日交多少”）。只写月份的按那个月 1 号。 */
export function daysToAsk(sentence: string, now: Date): number {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(now).split("-").map(Number);
  const today = Date.UTC(y, m - 1, d);
  let days = 14;
  for (const [, month, day] of sentence.matchAll(MONTH_DAY)) {
    // “may”当动词用的不会大写；句首的 May 后面没有日子，也不认。
    if (month === "May" && !day) continue;
    const at = (year: number) => Date.UTC(year, MONTH.indexOf(month), Number(day ?? 1));
    const left = Math.round(((at(y) >= today ? at(y) : at(y + 1)) - today) / 864e5);
    if (left < 1 || left > 15) continue;
    let ask = Math.max(1, left - 2);
    // fill 遇周末往后顺延，会越过那一天：先往前挪到工作日。
    while (ask > 1 && [0, 6].includes(new Date(today + ask * 864e5).getUTCDay())) ask--;
    days = Math.min(days, ask);
  }
  return days;
}

/** 要对方在哪天前答的空，换成真日期。 */
export function askDates(text: string, fill: (days: number, business?: boolean) => string, now = new Date()): string {
  // 看整句（“by [date], whether the board approves”），列表里的一条连同上面引它的那句；说的是过去的事不填。
  return text.replace(BY_DATE, (m, at: number, all: string) => {
    const before = all.slice(0, at).split(/\n|[.!?]\s/).pop()!;
    if (/\b(?:paid|sent|was|were|had|did)\b/i.test(before)) return m;
    // “I am filing my answer by [deadline]”：日子在法院文书上。
    if (/\b(?:answer|court|summons|complaint|lawsuit)\b/i.test(before) || /deadline/i.test(m) && MINE_OR_COURT.test(before)) return "by the deadline on the papers";
    if (MINE_OR_COURT.test(before)) return m;
    const lead = /^[ \t]*(?:\d+[.)]|[-•])/.test(before) ? all.slice(0, at).split("\n").findLast((l) => /:[ \t]*$/.test(l)) ?? "" : "";
    const after = all.slice(at + m.length).split(/\n|[.!?](?:\s|$)/)[0];
    return ASKS.test(`${lead} ${before} ${after}`) ? `by ${fill(daysToAsk(`${before} ${after}`, now))}` : m;
  });
}

/** 正文：先拿掉可有可无的和说事实的日期，再填期限和门牌，合并落款。fill 是把几天后算成日期。 */
export function shorten(letter: string, fill: (days: number, business?: boolean) => string, now = new Date()): string {
  let text = letter.split("\n").flatMap((l) => {
    if (PLACE_FIELD.test(l)) return [];
    const out = l.replace(OPTIONAL, "");
    return out !== l && !out.replace(/[\s,.;:()*#>-]/g, "") ? [] : CC.test(out) && out.includes("[") ? [] : [out];
  }).join("\n");
  // 方括号套方括号的压成一层（“[period, e.g. [date] through [date]]”）。
  text = text.replace(/\[([^\[\]\n,]*)(?:[^\[\]\n]*\[[^\[\]\n]*\])+[^\[\]\n]*\]/g, "[$1]");
  for (const [re, plain] of THEIRS) text = text.replace(re, plain);
  text = oneExample(text.replace(NOTE, "")).replace(FROM_PAPERS, "by the deadline on the papers");
  text = cap(text.replace(OPENING, "\u0001").replace(PHRASE, ""));
  text = text.replace(RANGE, (_, days: string, business?: string) => fill(Number(days), Boolean(business))).replace(WITHIN, "$114$2").replace(NUMBERED, "$1");
  text = askDates(text, fill, now);
  const lines = text.split("\n");
  const from = signedFrom(lines);
  // 寄信人那几行整行是空的，不改成 my home。
  const body = cap(lines.slice(0, from).map((l) => (sigLine(l) ? l : myPlace(l))).join("\n"));
  return placeToSign(oneSignature([...(from ? body.split("\n") : []), ...lines.slice(from)], from ? body.split("\n").length : 0).join("\n"))
    // 拿掉空以后多出来的空格（“for $2,300 .”）。
    // 开头的 Re: 行和标题重复。
    .replace(/^\s*\*{0,2}re\*{0,2}[ \t]*:[^\n]*\n(?=\s*dear\b)/i, "")
    .replace(/(?<=\S)[ \t]+(?=[.,;:](?:\s|$))/g, "").replace(/(?<=[^\s.!?])[ \t]{2,}(?=\S)/g, " ").trim();
}

/** 标题里的单元、地址空直接不写。 */
export const shortenSubject = (subject: string) => reword(subject)
  .replace(/[ \t]+v\.[ \t]+\[(?:your |owner(?:['’]s)? )?name\]/i, "")
  .replace(/,?[ \t]+received \[date[^\]\n]*\]/i, "")
  .replace(/^\[[^\]\n]*\][ \t]*[–—:-]+[ \t]*/, "")
  .replace(OPTIONAL, "")
  // 标题里的人名空不留（“animal for [Name]”“The Association, [Owner name]”）。
  .replace(/(?:[,:]?[ \t]+(?:for |from |of |to )?|^)\[(?!(?:HOA|association|community)\b)[^\]\n]*\bname\][ \t]*$/i, "")
  .replace(new RegExp(`(?:[,:]?[ \\t]+(?:for |at |on |of )?|^)(?:unit[ \\t]+)?(?:${HOME}|${UNIT})`, "gi"), "")
  .trim() || "A written request";

/** 换个说法意思不变的，总是换：收件人、协会名、对方回到哪儿这类。 */
const ALWAYS: [RegExp, string][] = [
  [/(?<=\b(?:fee|charge|fine|assessment|dues))[ \t]+of \$\[(?:amount|_+)\]/i, ""],
  [/,?[ \t]+by \[(?:payment )?method\]/i, ""],
  [/\[proof of payment[^\]\n]*\]/i, "proof of payment"],
  // 他自己的付款细节：收据已经附上，信里不必重写。
  [/,?[ \t]+(?:in the )?amount(?: of)?[ \t]+\$\[(?:amount|_+)\]/i, ""],
  [/[ \t]*\bThe (?:confirmation|receipt|check)(?: number)? is \[[^\]\n]*\]\./i, ""],
  [/[ \t]+in \[county\] County/i, ""],
  [/(?<=\bdiscuss )\[amount or schedule[^\]\n]*\]/i, "a schedule"],
  [/,?[ \t]+so by \[deadline(?: date)?\]/i, ""],
  [/,?[ \t]+or \[date and time 2\]/i, ""],
  [/^Dear \[(?:the )?(?:home)?owner(?:['’]s)?(?: (?:full )?name)?\]/im, "Dear Owner"],
  [/(?:,?[ \t]+(?:and|or)[ \t]+|,[ \t]*)\[[^\]\n]*\b(?:company|manager)\b[^\]\n]*\]/i, ""],
  [/^(To:?)[ \t]+\[[^\]\n]*\bmanager\b[^\]\n]*\]/im, "$1 the Property Manager"],
  [/^(To:?)[ \t]+\[[^\]\n]*\bboard president\b[^\]\n]*\](?:,[ \t]*\[(?:HOA|association|community)(?: name)?\])?/im, "$1 the Board President"],
  [/^Dear \[[^\]\n]*attorney[^\]\n]*\]/im, "Dear Counsel"],
  [/^\[[^\]\n]*neighbou?r[^\]\n]*\]/im, "Neighbor"],
  [/^(Hi|Hello|Dear) \[[^\]\n]*neighbou?r[^\]\n]*\]/im, "$1 Neighbor"],
  [/^(Hi|Hello) \[[^\]\n]*name[^\]\n]*\]/im, "$1"],
  [/(?<=\b(?:President|Secretary|Treasurer|Director)),[ \t]*\[(?:HOA|association|community)(?: name)?\]/i, ""],
  [/\[(?:HOA|association|community)(?:['’]s)?(?: name)?\]/i, "the Association"],
  [/,?[ \t]+from \[(?:start )?date\b[^\]\n]*\] (?:to|through|until) (?:today|date|the present|the date of (?:this|my) (?:request|letter))/i, " to date"],
  [/[ \t]+until \[date[^\]\n]*\]/i, " for now"],
  [/,?[ \t]+section \[(?:number|#)\]/i, ""],
  // “direct it to [name, email]” 拿掉就没了收件人，只动 to [payment method] 和 at/via 邮箱电话。
  [/[ \t]+(?:to \[payment method\]|(?<=\b(?:reply|respond|write)(?: to me)?[ \t]+)(?:at|via) \[(?:e-?mail|phone)[^\]\n]*\](?:[ \t]+or[ \t]+\[(?:phone|e-?mail)\])?)/i, ""],
];
/** 会丢掉一点内容的，只在格子超过四个时按信里先后换，换不了的留着。 */
const IF_MANY: [RegExp, string][] = [
  [/[ \t]+(?:for|in) \[(?:period|month|year|time period)\]/i, ""],
  // 只拿掉修饰用的钱数（“the $[amount] late fee”“a fee of $[amount]”）；要对方付的钱数不能没有。
  [/(?<=\b(?:the|a|this|that))[ \t]+\$\[(?:amount|_+)\](?=[ \t]+[a-z]+ (?:fee|charge|fine|assessment)|[ \t]+(?:fee|charge|fine|assessment))/i, ""],
];

function swap(text: string, rules: [RegExp, string][], wanted: (blank: string) => boolean): string {
  for (const [re, plain] of rules) {
    for (;;) {
      const all = new RegExp(re.source, `${re.flags}g`);
      const hit = [...text.matchAll(all)].find((m) => m[0].match(BLANK)?.some(wanted));
      if (!hit) break;
      // 在原文原位换（带前后文的写法单拿匹配到的那段换不动，会死循环）。
      const here = new RegExp(re.source, `${re.flags.replace("g", "")}y`);
      here.lastIndex = hit.index;
      const changed = text.replace(here, plain);
      let put = changed.slice(hit.index, changed.length - (text.length - hit.index - hit[0].length));
      if (!hit.index || text[hit.index - 1] === "\n") put = put.replace(/^[a-z]/, (c) => c.toUpperCase());
      const next = text.slice(0, hit.index) + put + text.slice(hit.index + hit[0].length);
      if (next === text) break;
      text = next;
    }
  }
  return text;
}
export const reword = (text: string) => swap(text, ALWAYS, () => true);
export function fewer(body: string, count: (body: string) => string[], most = 4): string {
  let text = reword(body);
  for (const rule of IF_MANY) text = swap(text, [rule], (b) => count(text).slice(most).includes(b));
  return text;
}
