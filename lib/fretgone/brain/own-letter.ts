// AI 自己在回话里写的信（2026-12-24 电脑串派活，二号笔记）：不是功能信，没有说明书，只能从文字里认。
// 认得出头尾才算信：头是主题行或称呼，尾是落款。认不出落款就当没有信，免得把聊天话寄出去。

import { takeNotes, tidyBlanks, tidySubject } from "./letter-blanks";

export const LETTER_STARTS = /^[ \t>*]*(?:subject\*{0,2}[ \t]*:|(?:to|re)\*{0,2}[ \t]*:\*{0,2}[ \t]*\S|dear\b|to (?:the |my |\[)|hello\b|hi [^\n]{0,40},|\[[^\]\n]*\],[ \t]*$)/im;
const SUBJECT = /^[ \t]*\*{0,2}subject\*{0,2}[ \t]*:\*{0,2}[ \t]*(.*?)\*{0,2}[ \t]*$/im;
const SALUTATION = /^[ \t]*(?:dear\b|hello\b|hi [^\n]{0,40},|\[[^\]\n]*\],[ \t]*$)/i;
const TO_THE = /^[ \t]*(?:to (?:the |my |\[)|to\*{0,2}[ \t]*:)/i;
const SIGN_OFF = /^[ \t]*(?:sincerely(?: yours)?|(?:best|kind|warm) regards|regards|best|respectfully(?: submitted)?|cordially|thank you|thanks)[,.]?(?:[ \t]*\[[^\]\n]*\])?[ \t]*$/i;
/** 整行是方括号占位；连着两行以上也算落款。 */
const PLACEHOLDER = /^[ \t]*(?:\[[^\]\n]*\][,.]?[ \t]*)+$/;
/** 落款之后的分隔线和交代怎么寄的话。 */
const AFTER = /^[ \t>*#]*(?:-{3,}|_{3,}|\*{3,}|[-•] |before you|send |attach |keep |note\b|next\b|if you\b)/i;
/** 落款下面的署名行：短、不像一句话（名字、房号、电话、[Your name]）。 */
const signature = (line: string) => PLACEHOLDER.test(line) || (line.trim().length <= 60 && !/[.!?…。！？:：*]$/.test(line.trim()) && !AFTER.test(line));

/** 一封信最多多少字：写的时候、改的时候、替他寄的时候都是这一个数。 */
export const MOST_LETTER = 8000;

type Span = { start: number; end: number };
const linesOf = (text: string) => [...text.matchAll(/^.*$/gm)].map((m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }));

// 单独交上来的信（write_letter、hand-in.ts）：头尾各一行看不见的字符，后面每一步照它认，不猜。
const OPEN = "\u2063\u2063\u2063", CLOSE = "\u2063\u2063";
const SEALED = /^\u2063{3}\n([\s\S]*?)\n\u2063{2}$/gm;
function sealedAt(text: string): (Span & { inner: string }) | undefined {
  const m = [...text.matchAll(SEALED)].pop();
  return m && { start: m.index, end: m.index + m[0].length, inner: m[1] };
}
export const sealed = (text: string) => Boolean(sealedAt(text));
/** 信整封放在引用或代码块里：框就是头尾，用不着再问。 */
export const framed = (text: string) => { const b = boxed(text), at = letterSpan(text); return Boolean(b && at && b.start === at.start && b.end === at.end); };
/** 去掉头尾记号，给不经过信框的出口用。 */
export const unsealed = (text: string) => text.replace(/^\u2063{2,3}\n?/gm, "");

/** 给信标死头尾。称呼只写了“Hello,”的，补上写给谁（手机走查伊州那封：看不出是写给物业还是董事会）。 */
export function sealLetter(letter: string, to = ""): string {
  const who = to.replace(/<[^>]*>|\S+@\S+/g, "").replace(/[\s,;(]+(?:cc|copied|copy|with a copy)\b.*$/i, "").replace(/\s+/g, " ").replace(/[\s,;:.]+$/, "").trim().replace(/^the /i, "");
  const inner = unsealed(letter).trim();
  const named = who && who.length <= 60 && !/[\u4e00-\u9fff[\]]/.test(who) ? inner.replace(/^[ \t]*(?:hello|hi|dear)[ \t]*,?[ \t]*$/im, `Dear ${who.charAt(0).toUpperCase()}${who.slice(1)},`) : inner;
  return `${OPEN}\n${named}\n${CLOSE}`;
}

/** 整封放在 ``` 代码块或 markdown 引用里的：框就是头尾，不用认落款。取最后一个像信的框。 */
function boxed(text: string): (Span & { inner: string }) | undefined {
  const sure = sealedAt(text);
  if (sure) return sure;
  const found = [
    ...[...text.matchAll(/^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```[ \t]*$/gm)].map((m) => ({ start: m.index, end: m.index + m[0].length, inner: m[1] })),
    ...[...text.matchAll(/(?:^[ \t]*>.*(?:\n|$))+/gm)].map((m) => ({ start: m.index, end: m.index + m[0].trimEnd().length, inner: m[0].replace(/^[ \t]*>[ \t]?/gm, "") })),
  ].filter((b) => LETTER_STARTS.test(b.inner));
  return found.sort((a, b) => a.start - b.start).pop();
}

/** 认不出落款：信后面单独一行 “---”，且它前面最后一行带方括号占位（“Reply to [email]. [Name], owner”），那一行就是结尾。 */
function ruled(lines: ReturnType<typeof linesOf>): Span | undefined {
  const from = lines.findIndex((l) => SUBJECT.test(l.text) || SALUTATION.test(l.text) || TO_THE.test(l.text));
  if (from < 0) return;
  for (let i = from + 1; i < lines.length; i++) {
    if (!/^[ \t]*---[ \t]*$/.test(lines[i].text)) continue;
    let last = i - 1;
    while (last > from && !lines[last].text.trim()) last--;
    if (last > from && /\[[^\]\n]+\]/.test(lines[last].text)) return { start: lines[from].start, end: lines[last].end };
  }
}

/** 直接写在回话里的：最后一个落款往前找最近的那个头。 */
function plain(text: string): Span | undefined {
  const lines = linesOf(text);
  const off = lines.findLastIndex((l, i) => SIGN_OFF.test(l.text) || (PLACEHOLDER.test(l.text) && !/,[ \t]*$/.test(l.text) && PLACEHOLDER.test(lines[i - 1]?.text ?? "")));
  if (off < 0) return ruled(lines);
  const before = lines.slice(0, off);
  const subject = before.findLastIndex((l) => SUBJECT.test(l.text));
  let greeting = before.findLastIndex((l) => SALUTATION.test(l.text));
  if (greeting < 0 && subject < 0) greeting = before.findLastIndex((l) => TO_THE.test(l.text));
  // 主题行和它下面几行内的称呼是同一封；隔得远的称呼是后面另一封。
  const from = subject >= 0 && greeting - subject <= 5 ? subject : greeting;
  if (from < 0) return;
  let end = off, blank = 0, names = 0;
  for (let i = off + 1; i < lines.length; i++) {
    const line = lines[i].text;
    if (!line.trim()) { if (names || ++blank > 1) break; continue; }
    if (names >= 6 || !signature(line)) break;
    end = i;
    names++;
  }
  return { start: lines[from].start, end: lines[end].end };
}

/** 信后面对他说的话：问他的、交代怎么寄的。不进信。 */
const TO_HIM = /[?？]["'”’）)*]*$|^[ \t*]*(?:before you|send (?:this|it)|attach|keep a|if you\b|note:|next\b|once you|let me know|one question\b)|\bthe letter\b|\bI['’]ll\b/i;
/** 署名那一段：信到这里为止，后面都是对他说的。 */
const SIGNED = /\[your (?:full )?name\b[^\]\n]*\]|^[ \t]*(?:sincerely|thank you|thanks|regards|best|respectfully)\b[,.]?[ \t]*(?:\n|$)/i;

/** 认不出落款的信（2026-12-24 邮件抽问两种：只有主题行；“To the Board of Directors” 起头、落款只是姓名房号、前后用 --- 隔开）。
 *  从主题行或称呼行认到末尾，末尾问他的话和交代除外。 */
function unsigned(text: string): Span | undefined {
  const subject = SUBJECT.exec(text);
  // “To: Board of Directors …” 起头、落款只有一行 “[Your name, unit, phone, email]”（2026-12-26 线上拖车那封：没认出来，信没进框，日期也没核）。
  const head = subject ?? /^[ \t>*]*(?:dear\b|to (?:the |my |\[)|to\*{0,2}[ \t]*:)[^\n]{0,80}(?<![.!?])$/im.exec(text);
  if (!head) return;
  const from = head.index + (subject ? head[0].length : 0);
  let rest = text.slice(from);
  const rule = subject ? null : /\n[ \t]*-{3,}[ \t]*(?=\n|$)/.exec(rest);
  if (rule) rest = rest.slice(0, rule.index);
  const parts: { text: string; end: number }[] = [];
  let at = 0;
  for (const gap of [...rest.matchAll(/\n[ \t]*\n|\n[ \t]*-{3,}[ \t]*\n/g), { index: rest.length, 0: "" }]) {
    const piece = rest.slice(at, gap.index);
    if (piece.trim()) parts.push({ text: piece.trim(), end: from + at + piece.trimEnd().length });
    at = gap.index! + gap[0].length;
  }
  const signed = parts.findIndex((p) => SIGNED.test(p.text));
  if (signed >= 0) parts.splice(signed + 1);
  // 只有称呼的：要有署名，或前后都用 --- 框住，不然分不出哪儿是信哪儿是聊天话。
  const framed = rule && /\n[ \t]*-{3,}[ \t]*\s*$/.test(text.slice(0, head.index));
  if (!subject && !framed && signed < 0) return;
  while (parts.length && TO_HIM.test(parts.at(-1)!.text)) parts.pop();
  return parts.length ? { start: head.index, end: parts.at(-1)!.end } : undefined;
}

/** 信在回话里的起止位置；有两封取后一封。 */
export function letterSpan(text: string): Span | undefined {
  const sure = sealedAt(text);
  if (sure) return { start: sure.start, end: sure.end };
  const box = boxed(text), open = plain(text);
  if (box && (!open || open.start < box.end)) return { start: box.start, end: box.end };
  return open ?? unsigned(text);
}

/** 回话里每一封信的起止，从前往后。单独交上来的有几封算几封。 */
export function letterSpans(text: string): Span[] {
  const sure = [...text.matchAll(SEALED)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  if (sure.length) return sure;
  const all: Span[] = [];
  for (let from = 0, at = letterSpan(text); at && at.end > at.start; at = letterSpan(text.slice(from))) { all.push({ start: from + at.start, end: from + at.end }); from += at.end; }
  return all;
}

export type OwnLetter = { subject: string; body: string; /** 从信里拿出来的、要人确认的话。 */ notes?: string[] };

/** “Re:” 行：没有 Subject 行时拿它当主题，正文里照样留着（打印出来的信要有这一行）。 */
const RE_LINE = /^[ \t>]*\*{0,2}re\*{0,2}[ \t]*:\*{0,2}[ \t]*(.*?)\*{0,2}[ \t]*$/im;

/** 称呼或主题上面的信头行：寄信人姓名、地址、日期、收信人、抄送、寄法。聊天话不算。 */
const HEAD_FIELD = /^\*{0,2}(?:from|to|cc|copy|date|via|sent via|re|attn|attention)\b[^.!?\n]{0,20}:/i;
const HEAD_DATE = /^(?:(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})$/i;
const HEAD_PLACE = /^\d+[\w-]*\s+.{0,40}\b(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|court|ct|circle|way|blvd|place|pl|terrace|trail)\b\.?(?:,.*)?$|,\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?$|^[\w.+-]+@[\w-]+\.\w+$|^\(?\d{3}\)?[ .-]?\d{3}[ .-]\d{4}$|^(?:via )?certified mail\b.{0,40}$/i;
const headLine = (line: string) => {
  const t = line.trim().replace(/\*\*/g, "");
  if (PLACEHOLDER.test(t) || HEAD_FIELD.test(t) || HEAD_DATE.test(t) || HEAD_PLACE.test(t)) return true;
  return t.length <= 80 && /\[[^\]\n]+\]/.test(t) && !/[.!?:。！？：]$/.test(t);
};

/** 信从信头开始算（2026-12-24 手机走查：信框和打印页丢了寄信人姓名、地址、日期）。 */
function headStart(text: string, start: number): number {
  const above = linesOf(text.slice(0, start)).reverse();
  let from = start, block = false;
  for (const l of above) {
    const t = l.text.trim();
    if (!t) { block = false; continue; }
    // 同一段信头里可以有不带记号的姓名行（“Jane Doe”）：下面已经认出信头行才算。
    if (!headLine(t) && !(block && /^(?:[A-Z][\w.'-]*\s){1,3}[A-Z][\w.'-]*$/.test(t))) break;
    from = l.start;
    block = true;
  }
  return from;
}

/** 信头上面最后一个非空行是 “Subject: …” 时，它也是这封信的（2026-12-26 手机走查：主题行和信头隔一个空行，
 *  主题框落到默认的 “A written request”，那一行还留在气泡里）。 */
function subjectAbove(text: string, from: number): { start: number; subject: string } | undefined {
  const line = linesOf(text.slice(0, from)).reverse().find((l) => l.text.trim());
  const found = line && SUBJECT.exec(line.text);
  return line && found ? { start: line.start, subject: found[1] } : undefined;
}

/** 信框里那封信在回话里的起止位置（含信头），页面把气泡里这一段折起来。 */
export function letterAt(text: string): [number, number] | undefined {
  const at = letterSpan(text);
  if (!at) return;
  if (boxed(text)?.start === at.start) return [at.start, at.end];
  const from = headStart(text, at.start);
  return [subjectAbove(text, from)?.start ?? from, at.end];
}

/** 交给法院的答辩状（2026-12-24 轻测：离答辩期限 10 天时网站自己起草了，照交可能算承认）：jimmy 12-23 定不做答辩，不给发送框。
 *  看的是这张纸是什么，不看写给谁：请书记官寄一份登记过的规约是普通信（2026-12-28）。写给法院、又像在答辩或提动议的才算。 */
const TO_COURT = /^[ \t>*]*(?:dear|to)\b:?(?: the)? (?:[\w.]+ ){0,3}?(?:clerk|judge|court|honou?rable)\b/im;
const ARGUES = /\b(?:this is|here is|enclosed is|attached is|please (?:file|accept|enter)|i (?:submit|file|am filing))\b[^.\n]{0,60}\b(?:response|answer|motion|defen[sc]es?|counterclaim|objection)\b|\bI (?:hereby )?(?:deny|admit|move (?:the court|to|for))\b|\b(?:I|we) (?:ask|request) (?:that )?(?:the|this) court\b|^[ \t]*(?:\d+[.)][ \t]*)?(?:denied|admitted)\b/im;
const PLEADING = [
  /^[ \t>*#]*IN THE [^\n]{0,100}\bCOURT\b/m,
  /\bPlaintiff\b[^\n]{0,80}\bv(?:s)?\.[^\n]{0,80}\bDefendant\b/i,
  /^[ \t>*#]*(?:DEFENDANT'?S )?ANSWER(?: AND (?:AFFIRMATIVE )?DEFENSES| TO (?:THE )?COMPLAINT)?[ \t*:]*$/m,
  /\bWHEREFORE\b/,
  /^[ \t>*#]*(?:(?:DEFENDANT|PLAINTIFF|RESPONDENT)['’]?S?['’]? )?MOTION (?:TO|FOR)\b[A-Z ,'’-]*[ \t*:]*$/m,
  /^[ \t>*]*subject\b[^\n]*\bmotion (?:to (?:dismiss|vacate|strike|quash|set aside|stay|compel)|for (?:summary|default|judgment|continuance|more time|extension))\b/im,
  /^[ \t>*]*subject\b[^\n]*\banswer\b[^\n]*\b(?:complaint|summons|lawsuit|civil action)\b/im,
];
export const isPleading = (text: string) => PLEADING.some((r) => r.test(text)) || (TO_COURT.test(text) && ARGUES.test(text));

/** 回话里的信：主题和正文。落款后的聊天话、法条闸脚注不进信。asIs：聊天那条路上直接写在话里的，也不收拾。 */
export function ownLetter(text: string, asIs = false): OwnLetter | undefined {
  const at = letterSpan(text);
  // 单独交上来的只看这一封：回话里另附的法院材料不连累它。
  if (!at || isPleading(sealed(text) ? text.slice(at.start, at.end) : text)) return;
  const box = boxed(text);
  const from = box && box.start === at.start ? at.start : headStart(text, at.start);
  const letter = box && box.start === at.start ? box.inner : text.slice(from, at.end);
  // 聊天那条路上交上来的信（chat-road.ts）：写成什么样就给什么样，空留给他填，这里不收拾。
  if (sealed(text) && process.env.FRETGONE_CHAT_ROAD !== "0") return letter.trim() ? { subject: SUBJECT.exec(letter)?.[1].trim() || "A written request", body: letter.replace(SUBJECT, "").trim() } : undefined;
  // 主题行有时写在框外面、紧挨着框。
  const above = subjectAbove(text, from);
  const subject = (SUBJECT.exec(letter)?.[1] ?? above?.subject)?.trim();
  const body = letter.replace(SUBJECT, "").trim();
  // 信上面那句“主题写……”里的主题。
  const told = /\bsubject\b[^"“\n]{0,20}["“]([^"”\n]+?)[.,]?["”]/i.exec(text.slice(0, above?.start ?? at.start))?.[1];
  if (asIs) return body ? { subject: subject || RE_LINE.exec(letter)?.[1].trim() || told || "A written request", body } : undefined;
  const { body: kept, notes } = takeNotes(body);
  return body ? { subject: tidySubject(subject || RE_LINE.exec(letter)?.[1].trim() || told || "A written request"), body: tidyBlanks(kept), ...(notes.length ? { notes } : {}) } : undefined;
}

/** 回话里的每一封信，各占一个框。n 是第几封（诉状不给框，数还占着）。没单独交上来的还是只认一封。 */
export function ownLetters(text: string, asIs = false): (OwnLetter & { at: [number, number]; n: number })[] {
  const all = sealed(text) ? letterSpans(text) : [];
  if (all.length > 1) return all.flatMap(({ start, end }, n) => { const own = ownLetter(text.slice(start, end)); return own ? [{ ...own, at: [start, end] as [number, number], n }] : []; });
  const own = ownLetter(text, asIs), at = letterAt(text);
  return own && at ? [{ ...own, at, n: 0 }] : [];
}

const INSIDE_DEPARTMENT = /\b(?:accounting|accounts(?: receivable)?|billing|assessments?|management|resident services|customer service) department\b/gi;

/** 称呼行里的人名（“Hi Bo,”“Dear Mr. Lee and Dana,”）。“All”“Sir or Madam”这类不是人名。 */
const NOT_A_NAME = /\b(?:all|everyone|team|sir|madam|there|committee|members?|owners?|homeowners?|residents?|friends?|fellow|whom|the|hoa|association|community|condominium|office|folks)\b/i;
function greetingNames(line: string): string[] {
  const rest = /^[ \t>*]*(?:dear|hi|hello|to|attn|attention)\b\*{0,2}:?\*{0,2}[ \t]*(.*?)[ \t]*[,:!—–]?\*{0,2}[ \t]*$/i.exec(line)?.[1] ?? "";
  return rest.split(/\s+(?:and|&)\s+|\s*[,/]\s*/).map((part) => part.replace(/^(?:Mr|Mrs|Ms|Mx|Miss|Dr)\.?\s+/i, "").trim())
    .filter((part) => /^\p{Lu}[\p{L}'’.-]*(?: \p{Lu}[\p{L}'’.-]*){0,2}$/u.test(part) && !NOT_A_NAME.test(part));
}

const INSIDE_ROLE = "(?:board (?:president|member|chair(?:man|woman|person)?|secretary|treasurer|director)|(?:vice[- ])?president|secretary|treasurer|director|chair(?:man|woman|person)|manager|managing agent|management(?: company| office| team)?)";
const OUTSIDE_ROLE = "(?:(?:home)?owners?|neighbou?rs?|tenants?|renters?|residents?|contractors?|vendors?|plumb(?:er|ing)|roof(?:er|ing)|electrician|landscap(?:er|ing)|towing|construction|attorneys?|lawyers?|counsel|insurance|insurer|adjuster|claims|collectors?|collections?|agent|realtor|inspector|seller|buyer|landlord|city|county)";
/** 名字前面紧挨着的身份：“board president Bo”“our manager, Dana”“the president's name is Bo”。 */
const before = (role: string, tail: string) => new RegExp(`\\b${role}${tail}(?:'s name is|,| is| named|\\s*[(:—–])?\\s*(?:(?:mr|mrs|ms|mx|dr)\\.?\\s+)?$`, "i");
/** 名字后面紧挨着的身份：“Bo, our treasurer”“Bo (the president)”“Dana from the management company”。 */
const after = (role: string, words: string) => new RegExp(`^(?:\\s*[,(—–]|\\s+-|,?\\s*(?:who\\s+)?(?:is|was)\\b|\\s+(?:from|at|with|of|on)\\b)\\s*(?:${words}\\s+){0,4}?${role}\\b`, "i");
const INSIDE_BEFORE = before(INSIDE_ROLE, ""), INSIDE_AFTER = after(`(?:${INSIDE_ROLE}|(?<=\\b(?:from|on|of) (?:our|the) )board)`, "(?:our|the|my|a|an|also|current|new|hoa|property|community|association)");
const OUTSIDE_BEFORE = before(OUTSIDE_ROLE, "(?:'s)?(?:\\s+(?:manager|agent|rep|guy|company|president))?"), OUTSIDE_AFTER = after(OUTSIDE_ROLE, "[\\w'’-]+");

/** 他自己的话里这个名字写的是董事会或物业的身份，而且从没写成外人。没写身份的按外人。 */
function insideByName(name: string, said: string): boolean {
  const forms = [name, ...name.split(" ").filter((w) => w.length > 1)].map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  let inside = false;
  for (const m of said.matchAll(new RegExp(`(?<![\\p{L}])(?:${forms.join("|")})(?![\\p{L}])`, "giu"))) {
    const head = said.slice(Math.max(0, m.index - 60), m.index), tail = said.slice(m.index + m[0].length, m.index + m[0].length + 80).split(/[.!?;\n]/)[0];
    if (OUTSIDE_BEFORE.test(head) || OUTSIDE_AFTER.test(tail)) return false;
    inside ||= INSIDE_BEFORE.test(head) || INSIDE_AFTER.test(tail);
  }
  return inside;
}

/** 写明是业主协会的叫法。光一个 association 不算（仲裁协会、律师协会也叫这个）。 */
const STRONG = /\b(?:(?:home|property|unit|condo(?:minium)?|lot|town ?home)?[ -]?owners?['’]?s?['’]? association|(?:community|condo(?:minium)?|town ?home) association|condominiums?|condos?|HOA|POA|COA)\b(?:['’]s)?/gi;
/** 一看就是外人的身份。 */
const OUT = /neighbou?r|\b(?:home)?owners?\b|\bresidents?\b|\btenants?\b|county|city of|department|insur|\bclaims?\b|adjuster|contractor|vendor|attorney|counsel|law (?:firm|office)|collection|\bclerk\b|\bcourt (?:clerk|of)\b|\bcommission|\bcouncil|\bmayor\b|\bpolice\b|\bsheriff|\bombuds|\bappeals\b|\bsupervisors\b|\beducation\b/i;
/** 也叫 board、manager 的外面单位。 */
const PUBLIC = /\b(?:village|town|township|city|state|school|district|municipal|borough|parish|federal|water|sewer|utilit(?:y|ies)|library|hospital|university|bank|mortgage|insurance|branch|regional|zoning|planning|health|licensing|towing|agency|authority)\b/i;
const CORE = /^(?:board|directors?|manager|management|president|secretary|treasurer|chair(?:man|woman|person)?|hoa)$/i;
const FILL = /^(?:the|to|my|our|your|of|for|at|or|dear|hello|hi|there|all|fellow|members?|property|community|managing|agent|company|office|team|association|officers?|vice|sir|madam|whom|it|may|concern|everyone|names?|full|last|mr|mrs|ms|mx|miss|dr|re|attn|attention)$/i;
type Side = { side: "in" | "out" | "unsure" | "names" | "none"; names: string[] };
/** 一行收信人是谁：明明白白是自己的协会或它的经理才是 in；“Village Board”“Claims Manager”这种前面还有别的词的，说不准。 */
function sideOf(line: string): Side {
  const p = line.replace(/<[^>]*>|\S+@\S+/g, " ").replace(/[*[\]()]/g, " ").replace(INSIDE_DEPARTMENT, "management").replace(STRONG, " HOA ");
  if (OUT.test(p)) return { side: "out", names: [] };
  const strong = /\bHOA\b/.test(p), names: string[] = [];
  if (PUBLIC.test(p) && !strong) return { side: "unsure", names };
  let sure = strong || /\bboard\b|\bdirectors\b|\b(?:property|community) manage/i.test(p), found = false, loose = false;
  for (const [i, part] of p.split(/([,;:]|\band\b|&|\/)/i).entries()) {
    if (i % 2) { loose = !/[,;:]/.test(part); continue; }
    const all = part.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [], core = all.findIndex((w) => CORE.test(w)), odd = all.map((w, n) => ({ w, n })).filter(({ w }) => !CORE.test(w) && !FILL.test(w));
    const named = odd.length > 0 && odd.length <= 4 && odd.every(({ w }) => /^\p{Lu}/u.test(w));
    if (core < 0) { if (!odd.length) continue; if (!named) return { side: "unsure", names }; if (loose || !found) names.push(odd.map((x) => x.w).join(" ")); continue; }
    // “President Bo”“Oak Hills HOA Board”“ABC Property Management”可以；“Water Board”“Board of Zoning”不行。
    const titled = named && odd[0].n > core && !/^(?:of|at|for)$/i.test(all[odd[0].n - 1]);
    if (odd.length && !(named && (strong || /\b(?:property|community) manage/i.test(part))) && !titled) return { side: "unsure", names };
    found = true;
  }
  if (!found) return { side: names.length ? "names" : "none", names };
  sure ||= !names.length;
  return { side: sure ? "in" : "unsure", names };
}

/** 收信的明明白白是他自己小区的董事会、经理、管理公司：发信按钮直接抄送我们带案号（watch=true）。其余、说不准的一律 "remind"，信里没有我们
 * （jimmy 2026-12-10：小区以外的人不抄送、不报名字；2026-12-28：村委会、理赔经理也叫 board、manager，曾经照抄送了）。
 * to 是写信时填的收信人：和称呼行两处都不能像外人。 */
export function letterWatch(body: string, other?: string, said?: string, to = ""): true | "remind" {
  const first = body.split("\n").find((l) => /^[ \t>*]*(?:dear\b|to\b|hello\b|hi\b|attn|attention)/i.test(l)) ?? "", greeting = /^[ \t>*]*to\b(?!\*{0,2}:).*[.?!]$/i.test(first) ? "" : first;
  const line = sideOf(greeting.replace(/^[ \t>*]*(?:dear|to|hello|hi|attn|attention)\b\*{0,2}:?/i, "")), who = sideOf(to);
  if ([line, who].some((x) => x.side === "out" || x.side === "unsure")) return "remind";
  // 名字：他自己话里写在旁边的身份才算（2026-12-26：“The board president Bo …”写成 “Hi Bo,”，整件事就丢了）。
  const known = (names: string[]) => names.every((name) => insideByName(name, said ?? ""));
  if (who.side === "in") return line.side === "names" || known(line.names) ? true : "remind";
  if (who.side === "names" && !who.names.some((n) => n.split(" ").some((w) => greeting.includes(w))) && !known(who.names)) return "remind";
  if (line.side === "in") return known(line.names) ? true : "remind";
  const names = said === undefined ? [] : [...greetingNames(greeting), ...(line.side === "none" ? who.names : [])];
  if (names.length) return known(names) ? true : "remind";
  // 没有称呼名字的（Hello,）和没给他的话时看卡上的对方。fellow_directors 是董事写给其他董事。
  return ["board", "manager", "management_company", "fellow_directors"].includes(other ?? "") ? true : "remind";
}
