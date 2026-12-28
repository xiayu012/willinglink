// AI 自己写的信出口把关（2026-12-24 电脑串派活，f20 读帖）：信会以他的名义寄出去，
// 信里的具体事实只认他自己在对话里说过的话，AI 的话不算证据。
// 他手里的证据、日期、钱数、门牌这类：代码在他的话里找得到字的直接算数，找不到的只是疑点（Doubt），由判断模型看意思定
// （2026-12-28：他用中文说“我妻子录了下来”“昨天”“四百五十块”，词表不认，真事被删、被挖空）。它说没说过，证据那句整句删、别的换那个词；它没答上就都不动。
// 判断模型说他没说过的句子只提醒他核对（check），不删：2026-12-27 删过半天，把“我没收到涨价通知”这种他明明说过、整封信就靠它的话也删了。
// 别的判断模型认为他没说过的句子不删、不改，列出来请他自己核对（2026-12-24 同 10 帖：判中 11 句，真编的 3 句，
// 其余是“附上通知”“已抄送房东”这类；删成空反倒要他重写。jimmy 12-18：拿不准就向本人确认）。
// 法条条号和期限不归这里（法条闸管）。
import { LEANS, POINTS_BACK } from "./applies";
import { sentences } from "./cited";
import { pointsBack, unsaidDuesStop, unsaidEvidence, unsaidPromise } from "./letter-promises";
import { letterSpan } from "./own-letter";

const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const DATE = new RegExp(`\\b${MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)?\\b(?:,? \\d{4})?|\\b${MONTH}\\.? \\d{4}\\b|\\b\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b`, "g");
const MONEY = /\$ ?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)? dollars\b/g;
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.-]*\w/g;
const PHONE = /\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g;
const UNIT = /\b(Unit|Apt\.?|Apartment|Lot|Suite)( ?#? ?)(\d[\w-]*)/g;
const STREET = /\b\d{1,6} (?:[A-Z][a-z]+ ){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Way|Boulevard|Blvd|Circle|Place)\b\.?/g;
const CASE_NO = /\b((?:case|claim|file|reference|account|ticket) (?:no\.?|number|#) ?)([\w-]*\d[\w-]*)/gi;
const CLAUSE = /\b((?:Section|Article|Rule|Paragraph) )(\d+(?:\.\d+)*(?:\([a-z0-9]+\))*|[IVXL]+\b)/g;
const OWN_PAPERS = /CC&Rs?|bylaws?|declaration|covenants?|rules and regulations|governing documents/i;
const OFFICERS = "President|Vice President|Treasurer|Secretary|Chairman|Chairwoman|Chairperson|Director|Manager";
const TITLED = new RegExp(`\\b(?:(${OFFICERS})|Mr\\.|Mrs\\.|Ms\\.|Dr\\.) ((?:[A-Z][a-z'-]+(?: [A-Z][a-z'-]+)?)|\\[[^\\]\\n]*\\])`, "g");
/** 大写但不是人名的词（只给带头衔的称呼用）。连着两个大写词就当人名的认法删了：同 10 帖误伤 10 处主题行和机构名（“Reasonable Accommodation”“Formal Complaint”），没拦到一个真名字。 */
const NOT_A_NAME = new Set(("Under Fla Mobile Homes Timeshares Division Board Directors Director Association Owners Owner Homeowners Homeowner Manager Management Property Community Condominium Committee Architectural Review Statutes Statute Code Civil Revised Act Fair Housing Department Urban Development Attorney General Court Small Claims United States Postal Service Certified Mail Return Receipt Dear Sir Madam To The Of Re Subject Section Article Rule Declaration Bylaws Rules Regulations Covenants Restrictions Governing Documents Sincerely Thank Thanks Regards Best Kind Warm Respectfully Cordially Hello Hi Please If I We You My Our Your This That Florida California Texas Virginia Washington Arizona Nevada Colorado Carolina North South New York Jersey Illinois Georgia Massachusetts Maryland Oregon Ohio Michigan Pennsylvania Hawaii Utah Tennessee Alabama County City Disabilities Americans Federal Law Annual Special Meeting Email Phone Address Name Date January February March April May June July August September October November December Monday Tuesday Wednesday Thursday Friday Saturday Sunday HOA").split(" "));

const MINE = /\b(I|I'm|I've|I'd|me|my|we|we've|our|us)\b/i;

/** 句尾挂着的“有附上的收据为证”：只摘这半句，前面他说过的留下。 */
const PROOF_TAIL = /,? (?:as )?(?:supported|documented|shown|evidenced|proven) (?:by|in) (?:the )?(?:enclosed|attached) [^,.;]+(?=[.;]?\s*$)/i;

// 他用中文写的日期和钱数换成信里的写法认（2026-12-24：“一万二”“十二月三号”被挖成 [amount] [date]）。
const EN_MONTHS = "January February March April May June July August September October November December".split(" ");
const ZH_DIGIT: Record<string, number> = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const ZH_UNIT: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };
/** “一万二”=12000，“四千五”=4500，“十二”=12，“廿三”不认。末尾单个数字顺着上一个单位往下一位。 */
export function zhNumber(x: string): number {
  if (/^\d+(?:\.\d+)?$/.test(x)) return Number(x);
  let total = 0, section = 0, digit = 0, last = 1;
  for (const c of x) {
    if (c in ZH_DIGIT) { digit = ZH_DIGIT[c]; if (c === "零") last = 1; continue; }
    if (c === "万") { total += (section + digit || 1) * 10_000; section = digit = 0; last = 10_000; continue; }
    const unit = ZH_UNIT[c];
    section += (digit || 1) * unit;
    digit = 0;
    last = unit;
  }
  return total + section + (last >= 100 ? digit * (last / 10) : digit);
}
const NUM = "[零一二两三四五六七八九十百千万\\d]";
const ZH_DATE = new RegExp(`(\\d{1,2}|[一二三四五六七八九十]{1,3})\\s*月\\s*(?:初\\s*([一二三四五六七八九十])|(\\d{1,2}|[一二三四五六七八九十]{1,3})\\s*[号日])`, "g");
const ZH_SUM = new RegExp(`[一二两三四五六七八九十\\d.]+[万千]${NUM}*`, "g");
function fromChinese(said: string): string {
  if (!/[\u4e00-\u9fff]/.test(said)) return said;
  const dates = [...said.matchAll(ZH_DATE)].map((m) => `${EN_MONTHS[zhNumber(m[1]) - 1] ?? ""} ${zhNumber(m[2] ?? m[3])}`);
  const sums = [...said.matchAll(ZH_SUM)].map((m) => {
    const [, head, tail] = /^(\d+\.\d+)([万千])/.exec(m[0]) ?? [];
    return String(head ? Math.round(Number(head) * (tail === "万" ? 10_000 : 1000)) : zhNumber(m[0]));
  });
  return [said, ...dates, ...sums].join("\n");
}

const digits = (s: string) => s.replace(/[^\d]/g, "");

// 日子按日子比，不按字面比：他写 1/1/22，信里写 January 1, 2022，是同一天（2026-12-27 线上挖成了 [date]）。
type Day = { m: number; d?: number; y?: number };
const monthOf = (name: string) => EN_MONTHS.findIndex((x) => x.toLowerCase().startsWith(name.toLowerCase().slice(0, 3))) + 1;
const year = (y?: string) => (y ? (y.length === 2 ? 2000 + Number(y) : Number(y)) : undefined);
const DAY_FORMS: [RegExp, (m: RegExpMatchArray) => Day][] = [
  [/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g, (m) => ({ y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) })],
  [/\b(\d{1,2})[/](\d{1,2})(?:[/](\d{4}|\d{2}))?\b/g, (m) => ({ m: Number(m[1]), d: Number(m[2]), y: year(m[3]) })],
  [/\b(\d{1,2})-(\d{1,2})-(\d{4}|\d{2})\b/g, (m) => ({ m: Number(m[1]), d: Number(m[2]), y: year(m[3]) })],
  [new RegExp(`\\b(${MONTH})\\.? (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (\\d{4}))?`, "gi"), (m) => ({ m: monthOf(m[1]), d: Number(m[2]), y: year(m[3]) })],
  [new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTH})\\b\\.?(?:,? (\\d{4}))?`, "gi"), (m) => ({ m: monthOf(m[2]), d: Number(m[1]), y: year(m[3]) })],
  [new RegExp(`\\b(${MONTH})\\.?,? (\\d{4})\\b`, "gi"), (m) => ({ m: monthOf(m[1]), y: year(m[2]) })],
];
const daysIn = (s: string): Day[] => DAY_FORMS.flatMap(([re, read]) => [...s.matchAll(re)].map(read));
/** 他说过的日子，加上今天（写信的日子），今天的不用问。 */
function saidDays(said: string, now: Date): Day[] {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(now).split("-").map(Number);
  return [...daysIn(said), { y, m, d }];
}
/** 信里的日子他说过没有：月日要对上；两边都写了年份，年份也要对上。只写月和年的，要月、年都对上。 */
const saidThat = (written: string, days: Day[]) => daysIn(written).some((w) => days.some((s) => s.m === w.m && (w.d ? s.d === w.d && (!w.y || !s.y || s.y === w.y) : s.y === w.y)));

/** 删掉几条以后编号接上：1. 2. 4. → 1. 2. 3.，(a) (b) (d) → (a) (b) (c)。 */
export function renumber(text: string): string {
  let num = 0, letter = 96;
  return text.split("\n").map((line) => line
    .replace(/^([ \t>*]*)(\d{1,2})([.)][ \t])/, (_, lead: string, n: string, tail: string) => { /* 比刚才小的是套在里面的小清单完了、回到外面那层：照原来的号。 */ num = n === "1" ? 1 : Number(n) > num ? num + 1 : Number(n); return `${lead}${num}${tail}`; })
    .replace(/^([ \t>*]*\(?)([a-h])(\)[ \t])/, (_, lead: string, c: string, tail: string) => { letter = c.charCodeAt(0) > letter && c !== "a" ? letter + 1 : 97; return `${lead}${String.fromCharCode(letter)}${tail}`; })).join("\n");
}

/** 讲规矩的金额（法定上限之类）：这一轮读到的材料里有这个数就留（2026-12-24 轻测：佛州“每次最多 $100”被挖掉）。 */
const CAP = /\b(?:(?:may|shall|can|must) ?not exceed|cannot exceed|not to exceed|no more than|not more than|up to|maximum|capped|per violation|in the aggregate|limit(?:s|ed)?\b[^.]{0,40}\bto)\b/i;

/** 一行里要问的句子。主题行、代码框、固定脚注不问；只剩方括号或标点的也不问。 */
function lineParts(line: string): { lead: string; rest: string; judged: string[] | null } {
  // 引用符号、列表号原样留着。
  const lead = line.match(/^[ \t>]*(?:(?:[-•]|\d+[.)])[ \t]+)?/)![0];
  const rest = line.slice(lead.length);
  if (!rest.trim() || /^(?:```|I left out )/.test(rest) || /^\*{0,2}subject\b/i.test(rest)) return { lead, rest, judged: null };
  return { lead, rest, judged: sentences(rest) };
}
const asked = (s: string) => /[A-Za-z\u4e00-\u9fff]/.test(s.replace(/\[[^\]\n]*\]/g, ""));

/** “dec 24”和“december 24”是同一天（照片记录的时间用缩写）。 */
const longMonths = (s: string) => s.replace(/\b(jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\.? (?=\d)/g, (_, m: string) => `${EN_MONTHS.find((x) => x.toLowerCase().startsWith(m.slice(0, 3)))!.toLowerCase()} `);

/** 带空、又只是请对方办事或讲打算的句子：他填空时自然会看到，不用列。说事实的带空也列。 */
const REQUEST = /^\W*(?:if\b|please\b|tell me\b|send\b|provide\b|let me\b|reply\b|i(?:['’]d| would)? (?:appreciate|request|like)\b|i(?: a|['’])m (?:writing to ask|asking)\b|we (?:request|ask)\b|请)/i;

/** 代码在他的话里找不到字的一处：哪一类、哪个字、在哪一句。 */
export type Doubt = { kind: "evidence" | "dues" | "date" | "amount" | "email address" | "phone number" | "address" | "unit number" | "case number" | "section number" | "name"; what: string; sentence: string };
export const doubtKey = (d: Doubt) => `${d.kind}|${d.what}|${d.sentence}`;

/** 一段信：逐行逐句看。判断模型说他没说过的句子记进 check，一个字不动；unsaid 说没说过的证据删句，日期、钱、称呼只换那个词。 */
function gateText(text: string, said: string, law: string, flagged: Set<string>, own: string, now: Date, unsaid: (d: Doubt) => boolean): { text: string; blanks: number; check: string[]; removed: string[] } {
  const low = longMonths(said.toLowerCase());
  const days = saidDays(said, now);
  const theyWrote = (x: string) => low.includes(longMonths(x.toLowerCase()));
  const numbers = new Set((said.match(/\d[\d,]*/g) ?? []).map(digits));
  const value = (x: string) => Number(x.replace(/[^\d.]/g, ""));
  const lawSums = new Set((law.match(MONEY) ?? []).map(value));
  const fromLaw = (s: string, m: string) => CAP.test(s) && !MINE.test(s) && lawSums.has(value(m));
  // 钱按数值比：他贴的通知写 $100.00、他说 $100，是同一笔。
  const amounts = new Set((said.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((x) => Number(x.replace(/,/g, ""))));
  // “$10k”“85k”是一万、八万五。
  for (const m of said.matchAll(/(\d[\d,]*(?:\.\d+)?) ?k\b/gi)) amounts.add(Number(m[1].replace(/,/g, "")) * 1000);
  // 他说的总数对半、三人四人分出来的数照留（$640 两户各 $320）。
  const shared = (m: string) => /\b(?:half|halves|share[ds]?|each|split|third|quarter)\b/i.test(text) && [...amounts].some((x) => [2, 3, 4].some((n) => Math.abs(x / n - value(m)) < 0.01));
  let blanks = 0;
  const blank = (mark: string) => { blanks++; return mark; };
  // 方括号里是留给他填的空（“[14/30] days”），不当日期和钱数核。
  const facts = (s: string, sentence = s.trim()) => s.split(/(\[[^\]\n]*\])/).map((part, i) => (i % 2 ? part : outside(part, s, (kind, what) => !unsaid({ kind, what, sentence })))).join("");
  const outside = (part: string, s: string, stands: (kind: Doubt["kind"], what: string) => boolean) => part
    .replace(DATE, (m) => (theyWrote(m) || saidThat(m, days) || stands("date", m) ? m : blank("[date]")))
    .replace(MONEY, (m) => (amounts.has(value(m)) || fromLaw(s, m) || shared(m) || stands("amount", m) ? m : blank("[amount]")))
    .replace(EMAIL, (m) => (theyWrote(m) || stands("email address", m) ? m : blank("[email]")))
    .replace(PHONE, (m) => (digits(said).includes(digits(m)) || stands("phone number", m) ? m : blank("[phone]")))
    .replace(STREET, (m) => (theyWrote(m.replace(/\.$/, "")) || stands("address", m) ? m : blank("[address]")))
    .replace(UNIT, (m, a, b, n) => (numbers.has(digits(n)) || stands("unit number", m) ? m : `${a}${b}${blank("[number]")}`))
    .replace(CASE_NO, (m, a, n) => (theyWrote(n) || stands("case number", m) ? m : `${a}${blank("[number]")}`))
    .replace(CLAUSE, (m, a, n) => (!OWN_PAPERS.test(s) || theyWrote(n) || stands("section number", m) ? m : `${a}${blank("[number]")}`))
    // 单独一个 president、treasurer 不再换成 [title]：称呼和抄送行里的“Board President”被挖掉（2026-12-24 手机走查）。
    .replace(TITLED, (m, title, name) => (!name.startsWith("[") && theyWrote(name) ? m : name.startsWith("[") && title && theyWrote(title) ? m : NOT_A_NAME.has(name.split(" ")[0]) || (!name.startsWith("[") && stands("name", m)) ? m : blank("[name]")));
  const check: string[] = [], removed: string[] = [];
  const lines = text.split("\n").flatMap((line) => {
    const { lead, rest, judged } = lineParts(line);
    if (!judged) return [/^I left out /.test(rest) || !rest.trim() ? line : lead + facts(rest)];
    // 带方括号的句子本来就要他填，不再列出来请他核对（手机走查：列出来的几乎全是待填的空）。
    // 停付会费他没说过就不要；没说过的打算和威胁列进清单，原句留着（letter-promises.ts）。带空的也列：里面的打算照样是替他说的。
    let gone = false;
    const noProof = (claim: string, x: string) => unsaidEvidence(claim, own).filter((what) => unsaid({ kind: "evidence", what, sentence: x.trim() })).length > 0;
    const kept = judged.map((whole) => {
      const tail = PROOF_TAIL.exec(whole)?.[0];
      if (!tail || !noProof(`I attached ${tail.replace(/^.*?(?:enclosed|attached) /i, "")}`, whole)) return { x: whole, whole };
      removed.push(tail.replace(/^,? /, ""));
      return { x: whole.replace(tail, ""), whole };
    }).filter(({ x, whole }) => {
      gone = noProof(x, whole) || (gone && (pointsBack(x) || LEANS.test(x))) || (removed.length > 0 && POINTS_BACK.test(x));
      if (gone) removed.push(x.trim());
      return !gone && !unsaidDuesStop(x, said);
    });
    // 清单里放挖过空之后的那句，和信里对得上。
    const made = kept.map(({ x, whole }) => {
      const out = facts(x, whole.trim()), line = out.trim();
      if ((unsaidPromise(x, said) || (flagged.has(x.trim()) && !(/\[[^\]\n]*\]/.test(x) && REQUEST.test(x)))) && !check.includes(line)) check.push(line);
      return out;
    });
    return made.join("").trim() ? [lead + made.join("").trimEnd()] : [];
  });
  const out = removed.length ? renumber(lines.join("\n").replace(/\n{3,}/g, "\n\n")) : lines.join("\n");
  return { text: out, blanks, check, removed };
}

/** 没落款时只认明确的信头，免得把聊天话当信。 */
const UNSIGNED = /^[ \t>*]*(?:subject\*{0,2}[ \t]*:|dear\b|hello\b[^\n]{0,40},|hi [^\n]{0,40},|to (?:the )?(?:board|management|association|hoa)\b[^\n.?!]{0,90}$)/im;

/** 边写边显示时信还没过关：认出信头就不再往屏幕上送，过完关的整段由页面换上。 */
export function holdLetter(emit: (piece: string) => void): (piece: string) => void {
  let seen = "", held = false;
  return (piece) => {
    if (held) return;
    const at = UNSIGNED.exec(seen + piece)?.index;
    if (at === undefined) { seen += piece; emit(piece); return; }
    held = true;
    if (at > seen.length) emit(piece.slice(0, at - seen.length));
  };
}

/** 回话里自己写的每封信在哪儿（从后往前找落款的；认不出落款的从称呼查到末尾）。信外面的话不动。 */
export function letters(reply: string): { start: number; end: number }[] {
  const at = letterSpan(reply);
  if (at) return [...letters(reply.slice(0, at.start)), at];
  const start = UNSIGNED.exec(reply)?.index;
  return start === undefined ? [] : [{ start, end: reply.length }];
}

/** 两三个词的小标题（“Contracts and invoices.”）不是在说他的事，拿去问会被判成“他没说过”（2026-12-24 线上）。 */
const longEnough = (s: string) => (/[\u4e00-\u9fff]/.test(s) ? (s.match(/[\u4e00-\u9fff]/g) ?? []).length >= 6 : (s.match(/[\p{L}\p{N}][^\s]*/gu) ?? []).length >= 4);

/** 信里要问“他说过没有”的句子。 */
export const letterSentences = (reply: string): string[] =>
  letters(reply).flatMap((at) => reply.slice(at.start, at.end).split("\n").flatMap((line) => (lineParts(line).judged ?? []).map((s) => s.trim()).filter((s) => asked(s) && longEnough(s))));

/** 把关。words 只放他自己说过的话；flagged 是判断模型认定他没说过的句子（letter-judge.ts），没核对成就传空的。check 是请他核对的句子、removed 是删掉的句子，按信里的先后。 */
export function gateLetters(reply: string, words: string, law = "", flagged: Set<string> = new Set(), /** 只有他本人说的话（不含对方的回信）：手里有什么证据只认这个。 */ own = words, now = new Date(), /** 判断模型认定他没说过的疑点；没核对成就什么都不删、不挖。 */ unsaid: (d: Doubt) => boolean = () => false): { text: string; blanks: number; check: string[]; removed: string[] } {
  const said = fromChinese(words);
  let text = reply, blanks = 0;
  const check: string[] = [], removed: string[] = [];
  for (const at of letters(reply).reverse()) {
    const got = gateText(reply.slice(at.start, at.end), said, law, flagged, own, now, unsaid);
    text = text.slice(0, at.start) + got.text + text.slice(at.end);
    blanks += got.blanks;
    check.unshift(...got.check.filter((x) => !check.includes(x)));
    removed.unshift(...got.removed);
  }
  return { text, blanks, check, removed };
}

/** 信里要拿去问判断模型的疑点：照把关的同一遍走，只记不改。 */
export function letterDoubts(replies: string[], words: string, law = "", own = words, now = new Date()): Doubt[] {
  const found = new Map<string, Doubt>();
  for (const x of replies) gateLetters(x, words, law, new Set(), own, now, (d) => { found.set(doubtKey(d), d); return false; });
  return [...found.values()];
}

/** 信从哪儿到哪儿；没落款的信认信头，到末尾为止。给别的出口代码用，别改到信里去。 */
export function letterOrHead(text: string): { start: number; end: number } | undefined {
  const at = letterSpan(text);
  if (at) return at;
  const start = UNSIGNED.exec(text)?.index;
  return start === undefined ? undefined : { start, end: text.length };
}
