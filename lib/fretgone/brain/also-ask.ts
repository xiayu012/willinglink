// 网站 AI 在聊天里想到的“对方必须回答的问题”，进到信里（2026-12-23 jimmy：“ai和功能代码结合得不够好啊。ai竟然不修改信内容”）。
// 以前它只能往固定栏位填事实，想到的关键一问没有位置，只留在聊天里；我只好一封一封事后补。
// 措辞是它的，规矩在这里：最多三条；引的法条必须是它这段对话里读过原文、或信里本来就有的；不带威胁、不带他没说过的金额、不带空格子。
// 这个文件网页和服务器都用（app/guide-letters.tsx 按答案重排正文），所以不引任何服务器代码。

export const MAX_ALSO_ASK = 3;
const MAX_LEN = 320;
const THREAT = /\b(sue|suing|lawsuit|legal action|litigat\w*|attorney|lawyer|court|damages|compensat\w*|police|report you|criminal|or else|pay me|reimburse me)\b|起诉|律师|法院|赔偿|报警/i;
// 问用户自己的话（“你们协会叫什么，信好写完”）混进来过，结果印在寄给董事会的信里（2026-12-23 线上实测）。
// “What is the name of the HOA and your name?”成了董事备忘录的第 3 项（2026-12-24 线上实测，18n2fyg）。
// “你家在哪个州？”也印进过寄给协会的信（2026-12-23，x8b8ar 线上实测）。
const TO_USER = /^which state\b|\b(?:which|what) state (?:is|are|do) (?:your|you|the) (?:home|house|property|unit|condo|hoa|community|association|live)\b|\b(?:the|this|your) letter (?:can|could|may|will) be (?:finished|completed|sent)\b|\b(?:finish|complete|finali[sz]e) (?:the|this|your) letter\b|\bwhat is (?:the|your) (?:hoa|association|community)(?:'s|’s)? name\b|\bname of your (?:hoa|association|community)\b|\bwhat (?:date|deadline) does (?:the|your) (?:\w+ )?(?:letter|notice) (?:give|say|set)\b|\bwhat(?:['’]s| is) the name of (?:the|your) (?:hoa|association|community|condo)\b(?!['’]s)|(?:\bwhat(?:['’]s| is| are)|\btell me|\band) your (?:full )?(?:name|address|unit number|lot number)\b/i;
const CITE = /§+\s*[\w.\-:()]+|\b(?:section|sec\.|chapter|article|statutes?|code|act)\s+[\w.\-:()]*\d[\w.\-:()]*/gi;
// 说的是“我们查过/读过”的话是对用户讲的，印进他寄给协会的信里就怪了（2026-12-24 线上实测：“…is not something the law we read requires”）。
const OUR_VOICE = /\b(?:we|i)(?:['’]ve| have)? (?:read|checked|searched)\b|\b(?:we|i)(?:['’]ve| have)? found no\b/i;
/** 实词的前五个字母：用来看两句话是不是在要同一样东西。 */
const stems = (x: string) => new Set((x.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []).filter((w) => !/^(that|this|with|from|have|were|been|each|every|please|which|their|them|your|will|what|when|show|send|provide|tell|give|state)$/.test(w)).map((w) => w.slice(0, 5)));
const same = (a: string, b: string) => { const x = stems(a); if (x.size < 4) return false; const y = stems(b); let n = 0; for (const w of x) if (y.has(w)) n++; return n / x.size >= 0.45; };
const flat = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** 同一个问题换了说法：字面重合不到一半，实词比对漏掉（2026-12-23 得州水压帖：连着三帖出现重复的请求）。 */
const CONCEPTS: [ask: RegExp, inLetter: RegExp][] = [
  [/\bwho (will|is going to|would|should) (pay|cover)\b/i, /\bwho (will|is going to) (pay|cover)\b/i],
  [/\bwho (authori[sz]ed|approved|ordered|instructed|arranged)\b/i, /\b(written authority|who (authori[sz]ed|approved|ordered|instructed|arranged)|person who (instructed|ordered|authori[sz]ed))\b/i],
  [/\b(one|single) (written )?(contact|person|point of contact)\b/i, /\b(one|single) (written )?(contact|person|point of contact)\b/i],
  [/^(did|was|has|have|whether|tell me whether)\b.{0,80}\bboard('s)? (vote|voted|approve[d]?|decide[d]?|decision)\b/i, /\bwhether the board (decided|voted|approved)\b/i],
  [/\b(stop|no|halt) (any |all )?(further|more|additional) (work|digging)\b/i, /\bno (further|more) work\b/i],
  // 今天就要挪车的信里已经请他们查车主、打电话、当天回话（2026-12-23，1938t2m：同一件事又问了三遍）。
  [/\b(who will (tell|contact|call|ask)|when will)\b.*\b(truck|car|vehicle|pickup|van|suv)\b/i, /\bcall the owner to move it\b/i],
  // “写明是哪一条，没有就书面确认没有”：信里已经分成两条要了（2026-12-23 读帖 1qzue6i、k6a5z2，连着两次重复）。
  [/\b(provision|section|rule)\b.*\bor (confirm|state|say)\b.*\b(none|no such|not exist)/i, /\b(exact )?provision, with its section number\b/i],
];
const sameQuestion = (ask: string, line: string) => CONCEPTS.some(([a, l]) => a.test(ask) && (l.test(line) || a.test(line)));

/** @param raw 模型交来的；said 用户自己说过的话；read 这段对话里工具返回过的原文（法条等）；body 代码写好的信。 */
export function keepAsks(raw: unknown, { said, read, body, covered = [] }: { said: string; read: string; body: string; covered?: RegExp[] }): string[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "string" && raw.trim() ? [raw] : [];
  const known = flat(`${read}\n${body}`);
  const has = flat(body);
  const money = flat(said);
  const out: string[] = [];
  for (const x of list) {
    if (typeof x !== "string") continue;
    let t = x.replace(/\s+/g, " ").replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim();
    if (t.length < 12 || t.length > MAX_LEN) continue;
    if (/\[[^\]]*\]|«|»|_{3,}/.test(t) || THREAT.test(t) || TO_USER.test(t) || OUR_VOICE.test(t)) continue;
    // 法条：只收读过原文的。认不出来源就整条不要，不替它留半句。
    if ((t.match(CITE) ?? []).some((c) => !known.includes(flat(c)))) continue;
    // 金额：只收他自己说过的数。
    if ((t.match(/\$\s?[\d,]+(?:\.\d+)?/g) ?? []).some((a) => !money.includes(flat(a)))) continue;
    if (covered.some((re) => re.test(t))) continue;
    if (!/[.!?]$/.test(t)) t += ".";
    // 信里已经有的不重复。
    const key = flat(t).slice(0, 48);
    if (has.includes(key) || out.some((o) => flat(o).slice(0, 48) === key)) continue;
    // 意思和信里某一项请求、或前面收下的一条大半重合的也不要（2026-12-23 线上实测：它又要了一遍逐项账单）。
    if (body.split("\n").filter((l) => /^\d+\.\s/.test(l)).some((l) => same(t, l) || sameQuestion(t, l.replace(/^\d+\.\s*/, ""))) || out.some((o) => same(t, o) || sameQuestion(t, o))) continue;
    out.push(t);
    if (out.length === MAX_ALSO_ASK) break;
  }
  return out;
}

/** 接在“Send me… / Tell me…”这类要求后面的，“Whether the street…”单独成句读不通：补上动词（2026-12-23 亚利桑那街道停车帖）。清单本身就是名词的不动。 */
const LOOSE = /^(Whether|What|When|Who|Why|How|Which|The|A|An|Any|Each|Every|All|Written|Copies|Proof|Evidence)\b/;
// 本来就是一句完整问话的（“Why was our shop denied …?”），前面加 Tell me 反而不通（2026-12-23，1fsl4a0），照原样放。
const QUESTION = /^(?:(?:Why|When|How|Where|Who|What|Which)\b(?: \w+)? (?:is|are|was|were|do|does|did|has|have|had|will|would|can|could|should)\b.*|.*, and (?:do|does|did|is|are|was|were|has|have|will|can)\b.*)\?$/;
const asOrder = (x: string, before: string) => (!QUESTION.test(x) && LOOSE.test(x) && !LOOSE.test(before.replace(/^\d+\.\s+/, "")) ? `${/^(A copy|An? |Copies|Any (record|document|photo)|Written|Proof|Evidence)/.test(x) ? "Send me" : "Tell me"} ${x[0].toLowerCase()}${x.slice(1)}`.replace(/\?$/, ".") : x);

/** 排进信里：有编号清单就接在最后一组后面续号；没有就在收尾那句之前单列。 */
export function withAlsoAsk(body: string, asks: string[] | undefined): string {
  if (!body || !asks?.length) return body;
  const lines = body.split("\n");
  let last = -1;
  for (let i = 0; i < lines.length; i++) if (/^\d+\.\s/.test(lines[i])) last = i;
  // 最后一组编号是“我答应这些条件”时，问题接上去就成了用户答应的条件（2026-12-23，1kcxnme：“我同意：8. 请出示规定”）。另起一组。
  let first = last;
  while (first > 0 && /^\d+\.\s/.test(lines[first - 1])) first--;
  if (last >= 0 && /\b(I|we) (agree|accept|promise|offer|will)\b.*:$/i.test(lines[first - 1] ?? "")) {
    lines.splice(last + 1, 0, "", "Please also answer:", ...asks.map((a, i) => `${i + 1}. ${asOrder(a, "")}`));
    return lines.join("\n");
  }
  if (last >= 0) {
    const n = Number(lines[last].match(/^(\d+)\./)?.[1] ?? 0);
    const before = lines[last];
    lines.splice(last + 1, 0, ...asks.map((a, i) => `${n + 1 + i}. ${asOrder(a, before)}`));
    return lines.join("\n");
  }
  const block = ["I also ask:", ...asks.map((a) => `- ${a}`), ""];
  const close = lines.findIndex((l) => /^(Please reply|Thank you|Sincerely|Regards)/i.test(l.trim()));
  if (close > 0) lines.splice(close, 0, ...block);
  else lines.push("", ...block.slice(0, -1));
  return lines.join("\n");
}
