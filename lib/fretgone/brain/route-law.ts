/**
 * 走法里的 law 一栏（读帖时手写的：“加州民法典5900起”“765 ILCS 605/18、19（未读原文）”“42 U.S.C. §3604”）认成州加条号，
 * 再到法条库里找以这一条开头的段落。库里找不到的条号不给模型看（2026-12-26 jimmy：走法要跟法条库连起来）。
 */
export type Cite = { state: string; sec: string; act?: string };
export type Linked = Cite & { id: string };
export type Passage = { id: string; url: string; body: string };

const STATE_WORDS: [string, RegExp][] = ([
  ["AL", "Alabama|\\bAla\\.|阿拉巴马"], ["AK", "Alaska|阿拉斯加"], ["AZ", "Arizona|\\bAriz\\.|A\\.R\\.S|\\bARS\\b|亚利桑那|亚州"], ["AR", "Arkansas|阿肯色"],
  ["CA", "California|\\bCal\\.|\\bCA\\b|\\bCiv(?:il)?\\b\\.?(?: Code)?|Corp\\.? Code|Davis-Stirling|加州|加利福尼亚"], ["CO", "Colorado|\\bColo\\.|C\\.R\\.S|科州|科罗拉多"], ["CT", "Connecticut|\\bConn\\.|康州|康涅狄格"],
  ["DE", "Delaware|\\bDel\\.|特拉华"], ["FL", "Florida|\\bFla\\.|\\bFL\\b|佛州|佛罗里达"], ["GA", "Georgia|O\\.C\\.G\\.A|\\bOCGA\\b|佐治亚|乔治亚"], ["HI", "Hawaii|\\bHRS\\b|夏威夷"], ["ID", "Idaho|爱达荷"],
  ["IL", "Illinois|\\bILCS\\b|伊利诺伊|伊州"], ["IN", "Indiana|\\bIC \\d|印第安纳"], ["IA", "Iowa|爱荷华"], ["KS", "Kansas|K\\.S\\.A|堪萨斯"], ["KY", "Kentucky|\\bKRS\\b|肯塔基"], ["LA", "Louisiana|路易斯安那"],
  ["ME", "Maine\\b|缅因"], ["MD", "Maryland|马里兰"], ["MA", "Massachusetts|M\\.G\\.L|G\\.L\\. c|麻州|马萨诸塞"], ["MI", "Michigan|\\bMCL\\b|密歇根"], ["MN", "Minnesota|\\bMinn\\.|明尼苏达"], ["MS", "Mississippi|密西西比"],
  ["MO", "Missouri|\\bRSMo\\b|密苏里"], ["MT", "Montana|\\bMCA\\b|蒙大拿"], ["NE", "Nebraska|内布拉斯加"], ["NV", "Nevada|\\bNRS\\b|内华达"], ["NH", "New Hampshire|\\bRSA\\b|新罕布什尔"], ["NJ", "New Jersey|N\\.J\\.S\\.A|新泽西"],
  ["NM", "New Mexico|NMSA|新墨西哥"], ["NY", "New York|\\bNYC\\b|\\bN\\.Y\\.|纽约"], ["NC", "North Carolina|N\\.C\\.G\\.S|\\b47[CF]-|北卡"], ["ND", "North Dakota|北达科他"], ["OH", "Ohio|\\bORC\\b|R\\.C\\. 53|俄亥俄"],
  ["OK", "Oklahoma|俄克拉"], ["OR", "Oregon|\\bORS\\b|俄勒冈"], ["PA", "Pennsylvania|Pa\\.? ?C\\.? ?S|宾州|宾夕法尼亚"], ["RI", "Rhode Island|罗德岛"], ["SC", "South Carolina|S\\.C\\. Code|南卡"], ["SD", "South Dakota|SDCL|南达科他"],
  ["TN", "Tennessee|T\\.C\\.A|田纳西"], ["TX", "Texas|\\bTex\\.|德州|得州|德克萨斯"], ["UT", "Utah|犹他"], ["VT", "Vermont|V\\.S\\.A|佛蒙特"], ["VA", "(?<!West )Virginia|\\bVa\\.|维州|弗吉尼亚"],
  ["WA", "Washington|\\bRCW\\b|\\bWash\\.|华州|华盛顿州"], ["WV", "West Virginia|W\\. ?Va\\.|西弗"], ["WI", "Wisconsin|\\bWis\\.|威斯康星"], ["WY", "Wyoming|怀俄明"], ["DC", "D\\.C\\. Code|华盛顿特区"],
] as [string, string][]).map(([code, words]) => [code, new RegExp(words, "i")]);
// “Civ”“CA”“Maine”这类大小写敏感的不怕多认：law 栏里只写法条。

const stateOf = (text: string) => STATE_WORDS.filter(([, re]) => re.test(text)).map(([c]) => c).sort((a, b) => (a === "WV" ? -1 : b === "WV" ? 1 : 0))[0];

/** 没写州时，只有这几种号一看就知道是哪州。 */
const byNumber = (sec: string) => (/^(71[5-9]|720|617)\.\d/.test(sec) ? "FL" : /^(209|82|202|207)\.\d/.test(sec) ? "TX" : "");

const SECTION = /(?<![\w.\-\/:])(\d{1,2}[A-Z]?:\d+[A-Z]?-\d+(?:\.\d+)?|\d{1,3}(?:\.\d+)?[A-Z]?(?:-\d+(?:\.\d+)?[A-Za-z]?)+|\d{1,3}[A-Z]?\.\d{1,6}[A-Z]?|\d{3,6}[a-z]?)(?![\w%]|\.\d|\s?[天日年元个户月%])/g;

export function parseCites(raw: string, known = ""): Cite[] {
  let text = String(raw ?? "").replace(/[（(][^（()）]*(?:读|原文|核)[^（()）]*[）)]/g, " ");
  const out: Cite[] = [];
  const add = (c: Cite) => { if (c.state && !out.some((o) => o.state === c.state && o.sec === c.sec && o.act === c.act)) out.push(c); };
  text = text.replace(/(\d+)\s*(U\.?S\.?C\.?|C\.?F\.?R\.?)\s*(?:§+\s*)?(\d+(?:\.\d+)?[a-z]?)(?:\([\w]+\))*/gi, (_, title, kind, sec) => { add({ state: "US", sec, act: `${title} ${kind.replace(/\./g, "").toUpperCase()}` }); return " "; });
  text = text.replace(/(\d+)\s*ILCS\s*(\d+)\s*\/\s*(\d+(?:[-.]\d+)*(?:\([\w]+\))*(?:\s*[、,]\s*\d+(?:[-.]\d+)*(?!\s*ILCS)(?:\([\w]+\))*)*)/gi, (_, chapter, act, list) => {
    for (const sec of String(list).replace(/\([\w]+\)/g, "").split(/[、,]/)) add({ state: "IL", sec: sec.trim(), act: `${chapter} ILCS ${act}` });
    return " ";
  });
  // 范围：两头同样写法的才算（“5200-5215”“209.006-209.007”）；“33-1803”“1-30”是一个条号。
  text = text.replace(/\b(\d{4})\s*[-–~至到]\s*(\d{4})\b/g, "$1、$2").replace(/\b(\d+)\.(\d+)\s*[-–~至到]\s*\1\.(\d+)/g, "$1.$2、$1.$3").replace(/\([\w]{1,4}\)/g, " ");
  const state = stateOf(String(raw)) || "";
  for (const m of text.matchAll(SECTION)) {
    const sec = m[1];
    if (/^(19|20)\d\d$/.test(sec) && !/civ|code|§/i.test(text.slice(Math.max(0, m.index - 12), m.index))) continue;
    add({ state: state || byNumber(sec) || known, sec });
  }
  return out;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 段落里这一条开头的位置（佛州官网的空格是 “&#x2003;”，2026-12-26 因此把 720.305 这些全当成库里没有）；正文里顺带提到的、目录里的一行不算。返回下标，没有是 -1。 */
export function headingAt(body: string, sec: string): number {
  const head = new RegExp(`(?:^|\\n)[ \\t|\\[]*(?:(?:§+|Sec(?:tion|\\.)|RCW|NRS|ORS|HRS|K\\.S\\.A\\.|C\\.R\\.S\\.)[\\s\\u00a0]*)?${escape(sec)}(?![\\d\\-]|\\.\\d)[ \\u00a0]?\\.?(?=(?:[\\s\\u00a0\\u2003]|&#x?[0-9a-fA-F]+;|&nbsp;)*(?:$|\\n|[—–]|[-:]\\s|[A-Z“"]|\\((?:1|a|A)\\)))`, "g");
  for (const m of body.matchAll(head)) {
    const at = m.index + (m[0].startsWith("\n") ? 1 : 0);
    // 目录：紧接着就是下一个条号的标题。要有像样的正文。
    const after = body.slice(at + m[0].length);
    const next = after.search(/\n[ \t|]*(?:(?:§+|Sec(?:tion|\.))\s*)?\d+[.\-]\d+[\w.\-]*\.?[\s\u00a0]*(?:[A-Z—–|]|\n)|\n[ \t]*(?:§+|Sec\.|Section)\s*\d/);
    if ((next < 0 ? after.length : next) >= 200) return at;
  }
  // 佛州整章页不分行：“… ch. 2024-221. 720.305&#x2003; Obligations of members; …”。目录里也这样写，所以同样要有像样的正文。
  for (const m of body.matchAll(new RegExp(`(?<=^|[.;]\\s)${escape(sec)}&#x2003;\\s*(?=[A-Z])`, "g"))) {
    const after = body.slice(m.index + m[0].length), next = after.search(/[.;]\s\d+\.\d+&#x2003;\s*[A-Z]/);
    if ((next < 0 ? after.length : next) >= 200) return m.index;
  }
  return -1;
}

/** 联邦法和伊州法还要对得上是哪一部。 */
const rightAct = (c: Cite, p: Passage) => {
  if (!c.act) return true;
  if (c.state === "IL") { const [chapter, , act] = c.act.split(" "); return new RegExp(`${chapter}[ -]ilcs[ -]${act}(?!\\d)`, "i").test(`${p.url}\n${p.body}`); }
  return new RegExp(`\\b${c.act.split(" ")[0]}\\b`).test(`${p.url}\n${p.body.slice(0, 600)}`);
};

/** 一批候选段落里挑以这一条开头的那段：官网优先。议案由调用方先去掉。 */
export function pickPassage(c: Cite, passages: Passage[]): Passage | undefined {
  const good = passages.filter((p) => rightAct(c, p) && headingAt(p.body, c.sec) >= 0);
  const official = (p: Passage) => (/\.gov\b|\.us\b/i.test(p.url) ? 0 : 1);
  return good.sort((a, b) => official(a) - official(b) || headingAt(a.body, c.sec) - headingAt(b.body, c.sec))[0];
}

/** 原文节选：从这一条的标题起；太长就留标题句和跟他的话、这一步沾得上的几句。 */
export function excerpt(body: string, sec: string, about: string, most = 600): string {
  const at = headingAt(body, sec);
  const from = body.slice(Math.max(at, 0)).replace(/&#x(?:2003|2002|2009|a0);|&nbsp;/gi, " ").replace(/&#x201[34];/gi, "—").replace(/&#(?:39|x27|x2019);/gi, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  if (from.length <= most) return from;
  const words = new Set((about.toLowerCase().match(/[a-z]{4,}/g) ?? []));
  const parts = from.match(/.+?(?:[.;](?=\s)|$)/g) ?? [from];
  const score = (s: string) => (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => words.has(w)).length;
  const best = parts.slice(1).map((s, i) => ({ s, i, n: score(s) })).sort((a, b) => b.n - a.n || a.i - b.i);
  const kept = [{ s: parts[0].slice(0, most / 2), i: -1 }];
  let size = kept[0].s.length;
  for (const x of best) {
    if (size + x.s.length > most) continue;
    kept.push(x);
    size += x.s.length;
  }
  return kept.sort((a, b) => a.i - b.i).map((x, k, all) => `${k && x.i !== all[k - 1].i + 1 ? "… " : ""}${x.s.trim()}`).join(" ").slice(0, most);
}
