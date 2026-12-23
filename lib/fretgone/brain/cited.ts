// 发出去之前的死代码闸（2026-12-23 线上实测：佛州租客问理算员带锁匠进门，回话说 Fla. Stat. 83.53 要求至少 12 小时通知，
// 条号和期限都不在这一轮读到的任何材料里，是凭记忆说的）。回话里的法条号和法定期限，要在这一轮读到的材料里找得到；
// 找不到的整句换成一句固定的话。只给人看的字，不往任何模型的提示里加东西。

const UNITS: [RegExp, string][] = [[/^(hours?|hrs?|小时)$/i, "hour"], [/^(business days?|working days?|个?工作日)$/i, "bizday"], [/^(calendar days?|days?|天)$/i, "day"], [/^(weeks?|周|个?星期)$/i, "week"], [/^(months?|个月)$/i, "month"], [/^(years?)$/i, "year"]];
const ONES = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const WORD = `(?:(?:${TENS.join("|")})(?:[- ](?:${ONES.slice(0, 9).join("|")}))?|${[...ONES].reverse().join("|")})`;
const DURATION = new RegExp(`(?<![\\d.,$])(\\d{1,4}|\\b${WORD}\\b)(?:\\s*\\(\\d{1,4}\\))?[\\s-]*(business days?|working days?|calendar days?|hours?\\b|hrs?\\b|days?\\b|weeks?\\b|months?\\b|years?\\b|小时|个?工作日|天|周|个?星期|个月)`, "gi");

const numberOf = (x: string) => {
  if (/^\d/.test(x)) return Number(x);
  return x.toLowerCase().split(/[- ]/).reduce((n, w) => n + (ONES.indexOf(w) >= 0 ? ONES.indexOf(w) + 1 : (TENS.indexOf(w) + 2) * 10), 0);
};
export const durations = (text: string) => [...text.matchAll(DURATION)].map((m) => ({ said: m[0].trim(), key: `${numberOf(m[1])} ${UNITS.find(([re]) => re.test(m[2]))![1]}` }));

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

/** 按句切开，各段接起来还是原文。“Fla. Stat.”“U.S.C.”里的点不算句号。 */
export function sentences(text: string): string[] {
  const out: string[] = [];
  for (const piece of text.split(/(?<=[。！？\n])|(?<=[.!?]["”)]?)(?=[ \t]+["“(]?[A-Z\u4e00-\u9fff])/)) {
    if (out.length && /(?:\b(?:Fla|Stat|Civ|Prop|Sec|Ann|Rev|Gen|Bus|Corp|Ch|No|Ga|Va|Ariz|Colo|Wash|Tex|Cal|Nev|Ill|Ind|Md|Mass|Mich|Minn|Ore|Tenn|Conn|Del|Haw|Kan|Ky|Mont|Neb|Okla|Wis|Wyo|vs?)|\b[A-Z])\.$/.test(out[out.length - 1])) out[out.length - 1] += piece;
    else out.push(piece);
  }
  return out;
}

// 联邦公平住房法这几条读过原文，信里在用（change-request.mjs、rental-request.mjs）。说到歧视的句子算读到。
// 2026-12-23 线上：泳池种族歧视题，“一年内向 HUD 投诉”这个最要紧的期限被拿掉了。
const FAIR = /discriminat|fair housing|\bHUD\b|歧视/i;
const FAIR_READ = "Fair Housing Act, 42 U.S.C. §3604, §3610, §3617: a complaint to HUD must be filed within one year.";

/** 这段话里读到的材料对不上的条号和期限。 */
export function unread(text: string, read: string): string[] {
  return sentences(text).flatMap((s) => {
    const all = FAIR.test(s) ? `${read} ${FAIR_READ}` : read;
    const flat = all.replace(/–/g, "-");
    const periods = new Set(durations(all).map((d) => d.key));
    const refs = citations(s);
    const late = refs.length || RULE.test(s) ? durations(s).filter((d) => !periods.has(d.key)) : [];
    return [...refs.filter((r) => !has(flat, r)).map((r) => r.said), ...late.map((d) => d.said)];
  });
}

// 只说“条号和期限”没读到：前后句可能已经讲了大方向，说成“这一点我没读过法律”会自相矛盾（2026-12-23 德州罚款题）。
export const UNREAD = "I have not read the text for the exact section or time limit here, so I am not stating it. Ask me to look it up and I will read it first.";
export const UNREAD_ZH = "具体条号和期限我没读到原文，先不说。您让我查法条，我读到再告诉您。";

const quoted = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 只摘掉句子里的条号、期限，意思留着：括号里的出处、“under …”“within …”这类能整段拿走的。摘完还有对不上的，返回空。 */
function trimmed(sentence: string, read: string): string {
  let out = sentence;
  for (const said of unread(sentence, read)) {
    const x = `${quoted(said)}(?:\\([\\w]+\\))*`;
    out = out
      .replace(new RegExp(`\\s*[(（](?:[^()（）]|\\([^()]*\\))*?${quoted(said)}(?:[^()（）]|\\([^()]*\\))*[)）]`, "g"), "")
      .replace(new RegExp(`,?\\s*\\b(?:within|under|pursuant to|per)\\s+(?:the )?(?:[A-Z][\\w.]*\\s+){0,4}${x}(?:\\s+(?:of|after|from)\\s+(?:(?:the|a|an|your)\\s+)?(?:incident|notice|date|event|violation|decision|it happen(?:ed|s)))?`, "gi"), "")
      .replace(new RegExp(`在?${x}(?:之)?(?:以)?内`, "g"), "");
  }
  if (out === sentence || unread(out, read).length) return "";
  out = out.replace(/^(\s*),\s*/, "$1").replace(/ +([,.;!?])/g, "$1");
  return out.replace(/^(\s*(?:[-•]\s*|\d+[.)]\s+)?)([a-z])/, (_m, a: string, b: string) => a + b.toUpperCase());
}

/** 没读到的条号或期限拿掉（摘得干净就只摘它，摘不干净整句拿掉），原地放一句固定的话（只放一次）。 */
export function onlyRead(text: string, read: string): string {
  let said = false;
  const zh = /[\u4e00-\u9fff]/.test(text);
  return sentences(text).map((s) => {
    if (!unread(s, read).length) return s;
    const lead = s.match(/^\s*(?:[-•]\s*|\d+[.)]\s+)?/)![0];
    const tail = s.match(/\s*$/)![0];
    const kept = trimmed(s, read).replace(/\s+$/, "");
    const fixed = said ? "" : zh ? UNREAD_ZH : UNREAD;
    said = true;
    if (kept) return `${kept}${fixed && !zh ? " " : ""}${fixed}${tail}`;
    return fixed ? `${lead}${fixed}${tail}` : tail.includes("\n") ? tail : "";
  }).join("").replace(/\n{3,}/g, "\n\n").trim();
}

/** 边写边给人看的那一路：攒够整句、查过了才放出去；碰到过不了的就停，整段由最后的成品换上。 */
export function readGate(emit: (piece: string) => void, read: () => string) {
  let held = "";
  let stopped = false;
  const release = (n: number) => {
    const ready = sentences(held).slice(0, n).join("");
    if (!ready || stopped) return;
    // 没有条号和期限的话不用去备材料。
    if (unread(ready, "").length && unread(ready, read()).length) { stopped = true; return; }
    emit(ready);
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
