import { chineseLine, isChinese } from "@/workers/gmail/talk-language.mjs";
import { unTyped } from "./typed-calls";
// 发出去之前的死代码闸（2026-12-23 线上实测：佛州租客问理算员带锁匠进门，回话说 Fla. Stat. 83.53 要求至少 12 小时通知，
// 条号和期限都不在这一轮读到的任何材料里，是凭记忆说的）。回话里的法条号和法定期限，要在这一轮读到的材料里找得到；
// 找不到的先打回重答一次（见下面 redoNote），重答后还有就只摘掉号和天数，末尾说一次没读到。

const UNITS: [RegExp, string][] = [[/^(hours?|hrs?|小时)$/i, "hour"], [/^(business days?|working days?|个?工作日)$/i, "bizday"], [/^(calendar days?|days?|天)$/i, "day"], [/^(weeks?|周|个?星期)$/i, "week"], [/^(months?|个月)$/i, "month"], [/^(years?)$/i, "year"]];
const ONES = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const WORD = `(?:(?:${TENS.join("|")})(?:[- ](?:${ONES.slice(0, 9).join("|")}))?|${[...ONES].reverse().join("|")})`;
const DURATION = new RegExp(`(?<![\\d.,$])(\\d{1,4}|\\b${WORD}\\b)\\+?(?:\\s*\\(\\d{1,4}\\))?[\\s-]*(business days?|working days?|calendar days?|hours?\\b|hrs?\\b|days?\\b|weeks?\\b|months?\\b|years?\\b|小时|个?工作日|天|周|个?星期|个月)`, "gi");

const numberOf = (x: string) => {
  if (/^\d/.test(x)) return Number(x);
  return x.toLowerCase().split(/[- ]/).reduce((n, w) => n + (ONES.indexOf(w) >= 0 ? ONES.indexOf(w) + 1 : (TENS.indexOf(w) + 2) * 10), 0);
};
// 中文的“一年内”“2 年以内”也算期限（只认带“内”的，“2026年”这类年份不算）。
const ZH_YEARS = /(?<![\d一二两三四五六七八九十])([一二两三四五六七八九十]|\d{1,2})\s*年(?=(?:之|以)?内)/g;
const zhNumber = (x: string) => (/^\d/.test(x) ? Number(x) : x === "两" ? 2 : "一二三四五六七八九十".indexOf(x) + 1);
export const durations = (text: string) => [
  ...[...text.matchAll(DURATION)].map((m) => ({ said: m[0].trim(), key: `${numberOf(m[1])} ${UNITS.find(([re]) => re.test(m[2]))![1]}` })),
  ...[...text.matchAll(ZH_YEARS)].map((m) => ({ said: m[0], key: `${zhNumber(m[1])} year` })),
];

// 条号：83.53、47F-3-102、33-1803、160/1-30、45:22A-48、3604。后面的 (2)(a) 款项不参与比对。
const NUM = "\\d+[A-Za-z]?(?:[.\\-:\\/–](?:\\d+[A-Za-z]?|[A-Z](?![A-Za-z])))*";
const MARK = `(?:§+|\\b(?:Fla\\.? ?Stat(?:\\.|utes?)?|F\\.S\\.|Stat(?:\\.|utes?)|(?<!\\b(?:zip|postal|area|dress) )Code(?: Ann\\.?)?|U\\.?S\\.?C\\.?|C\\.?F\\.?R\\.?|RCW|NRS|ORS|HRS|KRS|RSMo|MCL|MCA|NMSA|ILCS|RSA|ORC|R\\.C\\.|N\\.J\\.S\\.A\\.?|C\\.R\\.S\\.?|A\\.R\\.S\\.?|N\\.C\\.G\\.S\\.?|G\\.S\\.|K\\.S\\.A\\.?|O\\.C\\.G\\.A\\.?|Sections?|Sec\\.|Chapters?|Ch\\.))`;
const AFTER_MARK = new RegExp(`(${MARK})\\s*(?:§+\\s*)?(${NUM})`, "gi");
const BEFORE_MARK = new RegExp(`(?<![\\d$.])(${NUM})(?:\\([\\w]+\\))*,?\\s*(?:Fla\\.? ?Stat|F\\.S\\.|Florida Statutes)`, "gi");
const ZH_MARK = new RegExp(`第\\s*(${NUM})\\s*[条章节]`, "g");
const BARE = /(?<![\d$.,])(\d{2,3}\.\d{2,4})(?![\d%])/g;
const LAWISH = /\b(law|statutes?|act|code|fla)\b|法|条/i;

export type Ref = { said: string; num: string; chapter?: boolean };
export function citations(sentence: string): Ref[] {
  const found: Ref[] = [];
  const add = (said: string, raw: string, chapter = false) => {
    const num = raw.replace(/–/g, "-").replace(/[.\-:\/]+$/, "");
    if (!found.some((f) => f.num === num)) found.push({ said: said.trim(), num, ...(chapter ? { chapter } : {}) });
  };
  for (const m of sentence.matchAll(AFTER_MARK)) {
    // “Section 8”“Code 2” 这类短号不是条文号；§ 后面的一律算。
    const loose = /^(sec|ch|code)/i.test(m[1]);
    if (loose && m[2].length < 3) continue;
    add(m[0], m[2], /^ch/i.test(m[1]));
  }
  for (const m of sentence.matchAll(BEFORE_MARK)) add(m[0], m[1]);
  for (const m of sentence.matchAll(ZH_MARK)) if (m[1].length >= 3) add(m[0], m[1]);
  if (LAWISH.test(sentence)) for (const m of sentence.matchAll(BARE)) add(m[1], m[1]);
  return found;
}

// 只有说成“规矩要求的”期限才查；“三天前”“请他们 14 天内回话”这类不算。
const RULE = /\b(law|statutes?|act|requires?|required|requirement|entitle[sd]?|legally|deadline|notice|must|shall|at least|you (?:only )?have|gives? you)\b|法律|法规|条文|规定|必须|依法|期限|通知|至少/i;

const has = (read: string, r: Ref) => new RegExp(`(?<![\\d.\\-:])0*${r.num.replace(/[.\/]/g, "\\$&")}${r.chapter ? "(?![\\dA-Za-z])" : "(?![\\dA-Za-z]|[.\\-:]\\d)"}`, "i").test(read);

/** 这一句里引了、材料里没有的条号。 */
export const unreadRefs = (sentence: string, read: string): Ref[] => { const flat = read.replace(/–/g, "-"); return citations(sentence).filter((r) => !has(flat, r)); };

/** 按句切开，各段接起来还是原文。“Fla. Stat.”“U.S.C.”里的点不算句号。 */
export function sentences(text: string): string[] {
  const out: string[] = [];
  for (const piece of text.split(/(?<=[。！？\n])|(?<=[.!?]["”)]?)(?=[ \t]+["“(]?[A-Z\u4e00-\u9fff])/)) {
    if (out.length && /(?:\b(?:Fla|Stat|Civ|Prop|Sec|Ann|Rev|Gen|Bus|Corp|Ch|No|Ga|Va|Ariz|Colo|Wash|Tex|Cal|Nev|Ill|Ind|Md|Mass|Mich|Minn|Ore|Tenn|Conn|Del|Haw|Kan|Ky|Mont|Neb|Okla|Wis|Wyo|vs?)|\b[A-Z])\.$/.test(out[out.length - 1])) out[out.length - 1] += piece;
    else out.push(piece);
  }
  return out;
}

// 闸拦下时打回重答一次，对模型说的只有这一句（2026-12-24 jimmy 批了原句，一个字不许多；改动要再问他）。
const NOT_SENT = "[From our system] The reply you just wrote was not sent: these were not in anything you read in this turn: ";
export const redoNote = (missing: string[]) => `${NOT_SENT}${missing.join(", ")}.`;

// 信里请对方几天内答复，那是我们自己定的日子，不是法条的期限（2026-12-26 线上草坪案：“请三个工作日内回复，期限很短”里的天数被删了，提醒却还按那天设）。
// 只认“请……”起头、没引条号、也没提法律的句子；“请确认会照法律给 14 天通知”照旧要查。
const THIS_LETTER = "(?:(?:the )?(?:date|receipt) of )?this (?:letter|notice|request)";
// “Within 10 days of this letter, please …”也是我们自己定的日子。
const OUR_ASK = new RegExp(`^\\s*(?:(?:\\d+|\\(?[a-z])[.)]\\s*)?(?:(?:within|by|no later than)\\b[^,.;:]{0,40}?\\b(?:of|from|after) ${THIS_LETTER},?\\s*)?(?:Please\\b|I (?:ask|request|would (?:appreciate|like|be grateful))\\b|I['’]d (?:appreciate|like)\\b|请)`, "i");
const ours = (s: string) => OUR_ASK.test(s) && !LAWISH.test(s) && !citations(s).length;
/** 信里自己定的那几个日子；回话里再说到，也不算没读到。 */
const ourPeriods = (text: string) => sentences(text).filter(ours).flatMap((s) => durations(s).map((d) => d.said)).join("; ");

/** 法条常写“the 15th business day after”，回话写“15 business days”，是同一个期限（2026-12-27 德州查记录的期限因此被删）。 */
const plainDays = (read: string) => read.replace(/\b(\d{1,4})(?:st|nd|rd|th)(?=\s+(?:(?:business|working|calendar)\s+)?(?:day|hour|week|month)\b)/gi, "$1");

/** 这段话里读到的材料对不上的条号和期限。 */
export function unread(text: string, read: string): string[] {
  const own = ourPeriods(text);
  return sentences(text).flatMap((s) => {
    const flat = read.replace(/–/g, "-");
    const periods = new Set(durations(`${plainDays(read)}\n${own}`).map((d) => d.key));
    const refs = citations(s);
    if (ours(s)) return [];
    const late = refs.length || RULE.test(s) ? durations(s).filter((d) => !periods.has(d.key)) : [];
    return [...refs.filter((r) => !has(flat, r)).map((r) => r.said), ...late.map((d) => d.said)];
  });
}

const quoted = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// 中文年限只认后面跟“内”的写法，补一个“内”再认。
const isDuration = (said: string) => durations(`${said}内`).some((d) => d.said === said);

// 换掉条号时整个引法一起换：前面的卷号和法典名（“765 ILCS”“Transportation Code §”），后面的 “of the … Code”。
const CODE_WORD = "(?:(?!(?:The|Under|See|Check|Ask|Per|Your|A|An|If|And|But|So|Also|Read|Cite|Search|Look|In|On|Our|This|That)\\b)[A-Z][A-Za-z.&'’-]*\\s+)";
const BEFORE_REF = `(?:\\b\\d+\\s+)?(?:${CODE_WORD}{0,4}(?:Code|Act|Law|Stat\\.?|Statutes?|ILCS|U\\.?S\\.?C\\.?|C\\.?F\\.?R\\.?)(?: Ann\\.?)?,?\\s*(?:§+\\s*|(?:Sections?|Sec\\.)\\s+)?)?`;
const AFTER_REF = `(?:\\s+of\\s+the\\s+${CODE_WORD}{0,4}(?:Code|Act))?(?:\\s+statute\\b)?`;
const OWNER = "a|an|the|your|their|my|our|his|her|this|that";
// 期限后面跟这些词的，它自己就是那个名词（“30 days to ask”）；跟别的词是修饰语（“4-month waits”）。
const HEADS = "to|of|is|are|was|were|from|after|before|and|or|in|on|for|if|you|that|which|so|but|the|a|an";
/** 换完还读不通的样子。 */
const GARBLED = new RegExp(`\\b(?:${OWNER})\\s+(?:a set time|set time|the statute)\\b|(?:\\d|\\b(?:Code|Act|ILCS))\\s+the statute\\b|\\bstatute\\s+statute\\b`, "i");

/** 从一句话里只拿掉一个没读到的条号或天数，别的字原样留着。 */
export function without(sentence: string, said: string): string {
  const x = `${quoted(said)}(?:\\([\\w]+\\))*`;
  // 括号里的出处整个拿走。
  let out = sentence.replace(new RegExp(`\\s*[(（](?:[^()（）]|\\([^()]*\\))*?${quoted(said)}(?:[^()（）]|\\([^()]*\\))*[)）]`, "g"), "");
  const zh = chineseLine(sentence);
  if (isDuration(said)) {
    out = out
      .replace(new RegExp(`,?\\s*\\bwithin\\s+(?:the )?${x}(?:\\s+(?:of|after|from)\\s+${THIS_LETTER}|\\s+(?:of|after|from)\\s+(?:(?:the|a|an|your)\\s+)?(?:incident|notice|date|event|violation|decision|it happen(?:ed|s)))?`, "gi"), "")
      .replace(new RegExp(`(?:\\bat least\\s+)?${x}(?:['’]s?)?\\s+(?:(?:advance|prior|written)\\s+)*notice`, "gi"), "advance notice")
      .replace(new RegExp(`${x}[- ](?=(?:window|period|deadline|notice|wait|limit)\\b)`, "gi"), "")
      .replace(new RegExp(`(?:\\bat least\\s+)?${x}\\s+(before|in advance)\\b`, "gi"), "$1")
      .replace(new RegExp(`期限(?:是|为|只有)\\s*${x}(?:之)?(?:以)?内`, "g"), "期限有限，要尽早")
      .replace(new RegExp(`在?${x}(?:之)?(?:以)?内`, "g"), "")
      .replace(new RegExp(`(提前)(?:至少)?\\s*${x}`, "g"), "$1")
      // “usually at least 12 hours”这种补一句的说法整个拿走。
      .replace(new RegExp(`,\\s*(?:usually|typically|generally|normally)\\s+(?:at least\\s+)?${x}`, "gi"), "")
      // 修饰后面那个名词的整个拿走，冠词和 your 留着（“your 4-month waits”→“your waits”）。
      .replace(new RegExp(`(\\b(?:${OWNER})\\s+)?${x}(?<![sS])[\\s-]+(?=((?!(?:${HEADS})\\b)[a-z]+))`, "gi"), (m, owner: string | undefined, next: string) => (zh ? m : (owner ?? "").replace(/^([Aa])n? /, (_x, a: string) => `${a}${/^[aeio]/i.test(next) ? "n" : ""} `)))
      // 自己当名词的，冠词一起换（“the 30 days is”→“the set time is”）。
      .replace(new RegExp(`(\\b(?:${OWNER})\\s+)?(?:\\bat least\\s+)?${x}`, "gi"), (_m, owner?: string) => (zh ? `${owner ?? ""}一定时间` : owner ? `${owner}set time` : "a set time"));
  } else {
    out = out
      .replace(new RegExp(`,?\\s*\\b(?:under|pursuant to|per)\\s+(?:the )?(?:\\d+\\s+)?(?:[A-Z][\\w.]*\\s+){0,4}(?:§+\\s*)?${x}${AFTER_REF}`, "gi"), "")
      .replace(new RegExp(`第\\s*${x}\\s*[条章节]`, "g"), "相关条文")
      .replace(new RegExp(`(\\b(?:${OWNER})\\s+)?${zh ? "" : /^(?:Code|Stat|ILCS|U\.?S\.?C|C\.?F\.?R)/.test(said) ? `(?:\\b\\d+\\s+)?${CODE_WORD}{0,4}` : BEFORE_REF}${x}${zh ? "" : AFTER_REF}`, "g"), (_m, article?: string) => (zh ? "相关条文" : `${article ?? "the "}statute`));
  }
  out = out.replace(/^(\s*),\s*/, "$1").replace(/ +([,.;!?，。；])/g, "$1").replace(/(\S) {2,}/g, "$1 ");
  return out.replace(/^(\s*(?:[-•]\s*|\d+[.)]\s+)?)([a-z])/, (_m, a: string, b: string) => a + b.toUpperCase());
}

// 固定的话只在回话末尾说一次，说清是哪一样没读到。
export const footer = (zh: boolean, section: boolean, time: boolean) => zh
  ? `（${[section ? "具体条号" : "", time ? "具体期限" : ""].filter(Boolean).join("和")}我没读到原文，上面就没写。您让我查，我读到再告诉您。）`
  : `I left out ${[section ? "the exact section number" : "", time ? "the exact time limit" : ""].filter(Boolean).join(" and ")} because I have not read the text for ${section && time ? "them" : "it"}. Ask me to look it up and I will.`;

/** 挨着的几个都换掉了，只说一次（原来读成 “the statute and the statute”“the statute and 209 citations”）。 */
const oneStatute = (s: string) => s.replace(/\b(the statute)(?:(?:\s*,)?\s*(?:and|or|&)?\s*(?:the statute\b|\d+(?:[.:\-]\d+)*\s+citations?\b))+/gi, "$1");

/** 靠上一句才读得通的话。 */
const LEANING = /^\W*(?:it|that|this|these|those|which|also|and|so)\b|\b(?:it|them|those|these)[.!?]?["”)]?\s*$|\bwhich (?:version|one|of (?:them|these|those))\b/i;

/** 只把没读到的条号和天数拿掉，意思留着（2026-12-23：整句换掉时，连“这可能是种族歧视”也一起没了，比多引一个条号害处大）。 */
export function onlyRead(text: string, from: string): string {
  const read = `${from}\n${ourPeriods(text)}`;
  let section = false;
  let time = false;
  const all = sentences(text);
  // 整句拿掉以后，同一行里靠它才读得通的下一句一起走；读得通的留下，列表的横杠还给它
  // （2026-12-27 伊州预算帖：删了一条，剩下没头的“Confirm which version applies before you cite it.”）。
  let gone: string | undefined;
  const drop = (s: string, tail: string) => { gone = tail.includes("\n") ? undefined : gone ?? s.match(/^[ \t]*(?:[-•]|\d+[.)])[ \t]+/)?.[0] ?? ""; return tail.includes("\n") ? tail : ""; };
  const out = all.map((s) => {
    const mark = gone;
    if (mark !== undefined && LEANING.test(s)) return drop(s, s.match(/\s*$/)![0]);
    gone = undefined;
    const bad = unread(s, read);
    if (!bad.length) return mark ? mark + s.trimStart() : s;
    const tail = s.match(/\s*$/)![0];
    let kept = s.slice(0, s.length - tail.length);
    // 同一条号的另一种写法（“§ 1”“Section 1”）一次只认出一个：换到认不出为止。
    for (let left = bad, i = 0; left.length && i < 4; left = unread(kept, read), i++) {
      for (const said of left) {
        if (isDuration(said)) time = true;
        else section = true;
        kept = without(kept, said);
      }
    }
    // 还换不掉的绝不给看。
    if (unread(kept, read).length) return drop(s, tail);
    // 换不出通顺的句子就整句不要；全文只有这一句时留着换过的。
    if (GARBLED.test(kept) && !GARBLED.test(s) && all.filter((x) => x.trim()).length > 1) return drop(s, tail);
    return (mark ? mark + oneStatute(kept).trimStart() : oneStatute(kept)) + tail;
  }).join("").trim();
  if (!section && !time) return text;
  return `${out}\n\n${footer(isChinese(text), section, time)}`;
}

/** 边写边给人看的那一路：攒够整句、查过了才放出去；碰到过不了的就停，整段由最后的成品换上。 */
export function readGate(emit: (piece: string) => void, read: () => string, wrong: (sentence: string) => boolean = () => false) {
  let held = "";
  let stopped = false;
  const release = (n: number) => {
    const ready = sentences(held).slice(0, n).join("");
    if (!ready || stopped) return;
    if (sentences(ready).some(wrong)) { stopped = true; return; }
    // 没有条号和期限的话不用去备材料。
    if (unread(ready, "").length && unread(ready, read()).length) { stopped = true; return; }
    emit(unTyped(ready));
    held = held.slice(ready.length);
  };
  return {
    push(piece: string) {
      held += piece;
      // 最后一段可能还没写完（换行和中文句号结尾的算写完）。
      release(sentences(held).length - (/[。！？\n]$/.test(held) ? 0 : 1));
    },
    /** 这一段说完了：把扣着的最后一句也放出去。 */
    flush() { release(Infinity); },
  };
}
