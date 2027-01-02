// 问到时现查本州法条（2026-12-21 jimmy 同意）：全部州的法条段落建一次语义索引放在 fretgone.law_passage，
// 用问的话和“法条腔”两种问法各找几段。考题（含例外推翻一般规定的刁钻题）见本地工具目录 lawindex.mjs 那一套。
import { isChinese } from "@/workers/gmail/talk-language.mjs";
import { noted } from "./call-log";
import postgres from "postgres";
import { lawFits } from "@/lib/fretgone/features/home-kind";

/**
 * 库里实际有什么，照实告诉 AI（2026-12-28 数过：前几类每个州都有，打官司的规矩和刑法只有少数州有零星几段）。
 * 原来写着“每个州的法和联邦法”，它信了：密苏里那案子问“驳回以后能不能再告”，库里一条没有，它就停下，没上网。
 * 往库里加了新的一类，这一句要跟着改。
 */
export const LIBRARY_HOLDS = "It holds, for every state and federally: homeowners association, condominium, nonprofit corporation, real property, landlord and tenant, and fair housing law. It holds almost nothing on criminal law, court procedure or how long someone has to sue: those are on the web.";

const MODEL = "alibaba/qwen3-embedding-8b";
const DIM = 512;
const CODES: Record<string, string> = Object.fromEntries("alabama:AL alaska:AK american samoa:AS arizona:AZ arkansas:AR california:CA colorado:CO connecticut:CT delaware:DE district of columbia:DC florida:FL georgia:GA guam:GU hawaii:HI idaho:ID illinois:IL indiana:IN iowa:IA kansas:KS kentucky:KY louisiana:LA maine:ME maryland:MD massachusetts:MA michigan:MI minnesota:MN mississippi:MS missouri:MO montana:MT nebraska:NE nevada:NV new hampshire:NH new jersey:NJ new mexico:NM new york:NY north carolina:NC north dakota:ND northern mariana islands:MP ohio:OH oklahoma:OK oregon:OR pennsylvania:PA puerto rico:PR rhode island:RI south carolina:SC south dakota:SD tennessee:TN texas:TX us virgin islands:VI utah:UT vermont:VT virginia:VA washington:WA west virginia:WV wisconsin:WI wyoming:WY".match(/[a-z ]+:[A-Z]{2}/g)!.map((x) => x.trim().split(":")));

const KNOWN_CODES = new Set(Object.values(CODES));
export const stateCode = (state: string): string => {
  const s = state.trim();
  if (/^[A-Z]{2}$/.test(s)) return s;
  // “tx”“Washington, D.C.”“Texas (TX)”“State of Ohio”都认（原来悄悄当成没说州，只查联邦法）。
  const plain = s.toLowerCase().replace(/\./g, "").replace(/\([^)]*\)/g, " ").replace(/^\s*(?:the )?(?:state|commonwealth|territory) of /, "").replace(/\s+/g, " ").trim().replace(/ state$/, "");
  if (/^(?:washington,? )?dc$|^washington,? district of columbia$/.test(plain)) return "DC";
  if (/^(?:united states )?virgin islands$/.test(plain)) return "VI";
  if (CODES[plain]) return CODES[plain];
  if (plain.length === 2 && KNOWN_CODES.has(plain.toUpperCase())) return plain.toUpperCase();
  // “Austin, TX”“Columbus, Ohio”：认最后一个逗号后面那截。
  const tail = plain.includes(",") ? plain.slice(plain.lastIndexOf(",") + 1).trim() : "";
  return tail ? stateCode(tail.length === 2 ? tail.toUpperCase() : tail) : "";
};
/** 压根没说在哪个州（或说的就是联邦）。和“说了但认不出”分开。 */
const NO_STATE = /^(?:|us|usa|u\.s\.a?\.?|united states|federal|unknown|not given|not stated|n\/a|none)$/i;

/** 法条库里混进来的议案（没通过也在里面）：不能当现行法引（2026-12-23，1wu0ry6：南卡的信后面接了 1991 年一份议案的“空席可请法院派接管人”）。
 *  蒙大拿的现行法典网址里也带 bills，单独放行。 */
const BILL = "/bills?/|billtext|billstatus|legiscan";
const CODE_ANYWAY = "/mca/";
export const isBill = (url: string) => new RegExp(BILL, "i").test(url) && !new RegExp(CODE_ANYWAY, "i").test(url);

/** 法适用于哪些小区的原句，语义检索常常只捞到其中一半（2026-12-23，1clx7hz：堪萨斯只读到 58-4605 的“生效后设立”，
 *  回答说老小区大多不适用；58-4606(a) 其实把 2011 年前设立的也管进来了）。原文逐字摘录，固定放在最前面。 */
const SCOPE: Record<string, { url: string; text: string; when?: RegExp }> = {
  KS: {
    url: "https://www.hopb.co/kansas-uniform-common-interest-owners-bill-of-rights-act-chapter-58-article-46",
    text: "K.S.A. 58-4605(a): This act, and amendments thereto, apply to all common interest communities that contain 12 or more units that may be used for residential purposes and are created within this state after the effective date of this act. K.S.A. 58-4606(a): This act, and amendments thereto, apply to all common interest communities that contain 12 or more units that may be used for residential purposes created in this state before the effective date of this act; but this act, and amendments thereto, do not apply with respect to actions or decisions of an association or its board of directors concerning events and circumstances occurring before the effective date of this act. K.S.A. 58-4605(b): This section shall take effect on and after January 1, 2011.",
  },
  // 北卡：1999 年前设立的小区只适用清单里的几条，法定人数减半（47F-3-109(c)）不在里面（1ad76vs：回答说章程另有规定也照样减半，没提年份）。
  NC: {
    url: "https://www.hopb.co/north-carolina-hoa-laws-planned-community-act-chapter-47f",
    text: "N.C.G.S. 47F-1-102(a): This Chapter applies to all planned communities created within this State on or after January 1, 1999, except as otherwise provided in this section. 47F-1-102(c): Notwithstanding subsection (a) of this section, G.S. 47F-1-104 (Variation), G.S. 47F-2-103 (Construction and validity of declaration and bylaws), G.S. 47F-2-117 (Amendment of declaration), G.S. 47F-3-102(1) through (6) and (11) through (17) (Powers of owners' association), G.S. 47F-3-103(f) (Executive board members and officers), G.S. 47F-3-104 (Transfer of special declarant rights), G.S. 47F-3-107(a), (b), and (c) (Upkeep of planned community; responsibility and assessments for damages), G.S. 47F-3-107.1 (Procedures for fines and suspension of planned community privileges or services), G.S. 47F-3-108 (Meetings), G.S. 47F-3-115 (Assessments for common expenses), G.S. 47F-3-116 (Lien for sums due the association; enforcement), G.S. 47F-3-118 (Association records), and G.S. 47F-3-121 (American and State flags and political sign displays) apply to all planned communities created in this State before January 1, 1999, unless the articles of incorporation or the declaration expressly provides to the contrary",
  },
  // 新罕布什尔公寓：董事领报酬要每年三分之二通过。“officer” 的定义含全体董事，转述页常把 II-a 里的 “or board member” 丢掉
  // （1w4r49x：回答说不兼任干事的董事也许按附则一次表决就行）。只在捞到 356-B:40 时补原文。
  NH: {
    url: "https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm",
    when: /356-B:40(?![-\d])|officer shall not directly receive/i,
    text: "RSA 356-B:3, XXIII: “Officer” means any member of the board of directors or official of the unit owners' association. RSA 356-B:40, II-a: An officer shall not directly receive any salary or compensation from the association for the performance of duties as an officer or board member and shall not in any other way benefit financially from service to the association. II-b: If annually approved by a 2/3 majority of the voting interests present at a properly called meeting of the association, the association may waive the requirements of paragraph II-a.",
  },
};

/* 只在一部分县适用的整章。得州 Property Code 第 204 章（协会改章程、管外观的那些权力，§204.010）按 §204.002(a) 只适用于特定县的独栋类小区
 * （2026-12-24 读帖 1so96i9：回话把 §204.010 的权力说成得州全州的规矩）。适用范围跟着每一段条文走：语义检索常常只捞到权力那一段。
 * 库里查过一遍，按人口限县的适用条款只找到这一处。 */
const COUNTY_LIMITS: Record<string, { in: RegExp; says: string }> = {
  TX: {
    in: /\/PR\.204\.htm|\bSec\.\s*204\.\d|§\s*204\.\d/,
    says: 'Tex. Prop. Code §204.002(a), which limits all of chapter 204: "This chapter applies only to a residential real estate subdivision, excluding a condominium development governed by Title 7 that is located in whole or in part: (1) in a county with a population of 3.3 million or more; (2) in a county with a population of not less than 315,000 and not more than 351,000 that is adjacent to the Gulf of Mexico and that is adjacent to a county having a population of 3.3 million or more; or (3) in a county with a population of 275,000 or more that: (A) is adjacent to a county with a population of 3.3 million or more; and (B) contains part of a national forest."',
  },
};

/** 回话里引了只限部分县的那一章、却没说限县：末尾由代码补一句。 */
export function countyFooter(reply: string): string {
  if (!/(?:§+|\b(?:section|sec\.|code|chapter|ch\.))\s*204(?![\d])/i.test(reply) || /\bpopulation\b|\bHarris\b|\bHouston\b|\bcount(?:y|ies)\b|县/i.test(reply)) return reply;
  return `${reply}\n\n${isChinese(reply)
    ? "（得州 Property Code 第 204 章只适用于部分县：人口 330 万以上的县（休斯敦所在的 Harris）和个别相邻县的住宅小区，不含公寓。先确认您在哪个县。）"
    : "Texas Property Code chapter 204 applies only in some counties: Harris County (Houston) and a few next to it, and not to condominiums. Check which county your home is in before relying on it."}`;
}

export const withScope = (code: string, found: { url: string; text: string; head?: boolean }[]) => {
  const limit = COUNTY_LIMITS[code];
  if (limit) found = found.map((f) => (limit.in.test(`${f.url}\n${f.text}`) ? { url: f.url, text: `${limit.says}\n${f.text}` } : f));
  const s = SCOPE[code];
  return s && found.length && (!s.when || found.some((f) => s.when!.test(f.text))) ? [{ url: s.url, text: s.text }, ...found] : found;
};

// 段落本身常常不说自己出自哪部法典（2026-12-27：得州 2308 章末尾写着“Renumbered from Transportation Code”，回话就说成了交通法典，其实是职业法典）。
// 只从网址认，认不准的照给网址，不猜。
const TEXAS: Record<string, string> = Object.fromEntries("AG:Agriculture Code,AL:Alcoholic Beverage Code,BC:Business and Commerce Code,BO:Business Organizations Code,CP:Civil Practice and Remedies Code,CR:Code of Criminal Procedure,ED:Education Code,EL:Election Code,ES:Estates Code,FA:Family Code,FI:Finance Code,GV:Government Code,HR:Human Resources Code,HS:Health and Safety Code,IN:Insurance Code,LA:Labor Code,LG:Local Government Code,NR:Natural Resources Code,OC:Occupations Code,PE:Penal Code,PR:Property Code,PW:Parks and Wildlife Code,TN:Transportation Code,TX:Tax Code,UT:Utilities Code,WA:Water Code".split(",").map((x) => x.split(":")));
const CALIFORNIA: Record<string, string> = { BPC: "Business and Professions Code", CCP: "Code of Civil Procedure", CIV: "Civil Code", CORP: "Corporations Code", GOV: "Government Code", HSC: "Health and Safety Code", PEN: "Penal Code", VEH: "Vehicle Code" };
export function source(url: string): string {
  const tx = /\btexas\.gov\/.*?(?:\/|docName=)([A-Z]{2})\.\d+[A-Z]?\.(?:htm|pdf)/i.exec(url)?.[1]?.toUpperCase();
  if (tx && TEXAS[tx]) return `Texas ${TEXAS[tx]}`;
  const mirror = ({ "bus._orgs": "BO", occ: "OC", prop: "PR", transp: "TN", "loc._gov't": "LG", water: "WA" } as Record<string, string>)[/texas\.public\.law\/statutes\/tex\._(.+?)\._code/i.exec(url)?.[1]?.toLowerCase() ?? ""];
  if (mirror) return `Texas ${TEXAS[mirror]}`;
  const ca = /leginfo\.legislature\.ca\.gov\/.*[?&]lawCode=([A-Z]+)/i.exec(url)?.[1]?.toUpperCase();
  if (ca && CALIFORNIA[ca]) return `California ${CALIFORNIA[ca]}`;
  // hopb.co 的网址里写着法的名字。
  const slug = /\bhopb\.co\/([a-z0-9-]+)\/?(?:[?#]|$)/i.exec(url)?.[1];
  if (slug && /-(act|law|code)(-|$)/.test(slug)) return slug.split("-").map((w) => (/^(ilcs|ars)$/.test(w) ? w.toUpperCase() : /^(of|and|the)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  return url;
}
/** 只在把原文交出去时加这一行；认条号的那几处照旧看原文。 */
export const named = (url: string, text: string) => (url ? `[From: ${source(url)}]\n${text}` : text);

let db: ReturnType<typeof postgres> | undefined;

/** 联邦条文（state = 'US'）另查一路，只接在本州结果后面，本州的一段不少。
 *  门槛：比本州语义排第 12 的那段还远的不要（和问题不沾边的联邦条文不带进来）；本州一段也没有时不设门槛。 */
const FEDERAL_RANK = 12;
export const FEDERAL_MAX = 4;
export function federalPick<T extends { id: string; dist: number }>(stateDists: number[], federal: T[]): T[] {
  const sorted = [...stateDists].sort((a, b) => a - b);
  const cut = sorted[Math.min(FEDERAL_RANK, sorted.length) - 1] ?? Infinity;
  const best = new Map<string, T>();
  for (const r of [...federal].sort((a, b) => a.dist - b.dist)) if (r.dist <= cut && !best.has(r.id)) best.set(r.id, r);
  return [...best.values()].slice(0, FEDERAL_MAX);
}

/** 问法里这些词哪条标题都可能带，拿去对标题只会添噪音。 */
const PLAIN_WORDS = /^(association|associations|homeowners?|owners?|property|community|communities|condominium|texas|florida|state|statute|what|when|which|where|whether|does|this|that|their|they|them|with|from|have|apply|applies|about|under|must|shall|exceptions?|including|there|would|could)$/;
export const headWords = (question: string) => [...new Set(question.toLowerCase().match(/[a-z]{4,}/g) ?? [])].filter((w) => !PLAIN_WORDS.test(w)).slice(0, 16);

// 长条文切开后，后面几段以 “[§ 3604, continued]” 开头（scripts/law-fill.mjs），也认。
export const sectionAt = (text: string) => (text.match(/^\s*\[§\s*(\d[\w.\-:\/]*), continued\]/) ?? text.match(/^\s*(?:Sec(?:tion|\.)?|§)?\s*(\d[\w.\-:]*?)[.:]?\s/))?.[1];

/** 记进步骤：这次取到了哪几条（段首认得出条号的）。带 * 的是原来的语义、词面两路也取到的，不带的只靠对标题。 */
export const gotSections = (passages: { text: string; head?: boolean; old?: boolean }[]) => [...new Set(passages.flatMap((p) => { const n = sectionAt(p.text); return n ? [`${n}${!p.head || p.old ? "*" : ""}`] : []; }))].join(",").slice(0, 600);

/** 读法里没提到、标题却对得上的那几条（原文照给）。条号从段首的 “Sec. 22.211.” 这类抬头认。 */
export function unmentioned(passages: { text: string; head?: boolean }[], reading: string): string[] {
  return passages.filter((p) => p.head).filter((p) => {
    const num = sectionAt(p.text);
    return num && !reading.includes(num);
  }).slice(0, 4).map((p) => p.text.slice(0, 1000));
}

/** 他没说在哪个州（或认不出）：联邦法哪个州都管，照样能查（2026-12-26 斧头案：不许孩子在公共区域玩，公平住房法就在库里，没说州就一段也拿不到）。 */
export const lawCode = (state: string) => stateCode(state) || "US";

/** 问法里点名的条号（“Civil Code 5551”“765 ILCS 605/14.5”“42-1903.10”）。光秃秃的整数（10 days、20 percent、2025）不算。 */
/** 点名的是联邦法（“42 U.S.C. 3617”“24 CFR 100.7”）：条号也到联邦那一份里找。 */
const FEDERAL_NAMED = /\bU\.?\s?S\.?\s?C\b|\bC\.?\s?F\.?\s?R\b|\bfederal\b/i;
export function sectionNumbers(questions: string[]): string[] {
  const text = questions.join("\n");
  const found: { at: number; n: string }[] = [];
  // 跟在 § / Section / Code 这类记号后面的：三个字以上就算（“Section 8”不算）。
  for (const m of text.matchAll(/(?<!\b(?:zip|area|postal|dress|building) )(?:§+|\b(?:sections?|sec\.|code|stat(?:\.|utes?)|rcw|nrs|ors|ilcs|rsmo|mcl|u\.?\s?s\.?\s?c\.?(?:\s?a\.?)?|c\.?\s?f\.?\s?r\.?))\s*(?:§+\s*)?(\d+[A-Za-z]?(?:[.:/\-]\d+[A-Za-z]?)*)((?:(?:\([A-Za-z0-9]{1,4}\))*(?:,\s*(?:and\s+|or\s+)?|\s+(?:and|or|&)\s+)\d{3,}[A-Za-z]?(?![\w%.:/\-]*\d)(?!\s*(?:percent|days?|months?|years?|hours?|weeks?|times|units?|homes?|owners?)\b))*)/gi)) {
    if (m[1].length >= 3) found.push({ at: m.index + m[0].length - m[2].length - m[1].length, n: m[1] });
    // “42 U.S.C. 3604, 3617”：后面跟着的也是条号（年份不算）。
    for (const more of m[2].matchAll(/(?<![\w(])\d{3,}[A-Za-z]?/g)) if (!/^(?:19|20)\d\d$/.test(more[0])) found.push({ at: m.index + m[0].length - m[2].length + more.index, n: more[0] });
  }
  // 没有记号的：得是带 . : / - 的写法，且不是日期、区间、钱数、小数。
  for (const m of text.matchAll(/(?<![\w$.,:/\-])\d+[A-Za-z]?(?:[.:/\-]\d+[A-Za-z]?)+(?![\w%]|[.:/\-]\d|\s*(?:percent|days?|months?|years?|hours?|weeks?|times)\b)/g)) {
    const parts = m[0].split(/[.:/\-]/);
    if ((parts.every((p) => p.length <= 2) && !/^\d{2}\.\d{2}$/.test(m[0])) || parts.every((p) => /^(?:19|20)\d\d$/.test(p))) continue;
    if (/^\d{4}-\d\d-\d\d$|^\d\d?\/\d\d?\/\d{2,4}$/.test(m[0]) || /^\d\.\d+$/.test(m[0])) continue;
    found.push({ at: m.index, n: m[0] });
  }
  return [...new Set(found.sort((a, b) => a.at - b.at).map((x) => x.n))].slice(0, 4);
}

// 华盛顿特区的法典把连字符印成长横（42–1903.10）。
const reText = (n: string) => n.replace(/[.]/g, "\\.").replace(/-/g, "[-–‑]");
/** 整个号出现（5551 不认 55512、5551.2）。写给 Postgres 的正则。 */
const whole = (n: string) => `(^|[^0-9A-Za-z.:/-])${reText(n)}($|[^0-9A-Za-z.:/-]|[.:/-]($|[^0-9]))`;
/** 这一条从这里开始（“§ 5551 (a) For …”“Sec. 14.5. Distressed …”），不是别的条文提到它（“pursuant to Section 5551.”）。 */
export const startsHere = (n: string) => `(§|&sect;|Sec\\.)\\s*${reText(n)}\\.?\\s+[(A-Z]`;

/** 只是目录的段落：一串条号加标题，没有一句规定。 */
export const onlyContents = (text: string) => (text.match(/(?:^|\s)(?:§\s*)?\d{1,5}[A-Za-z]?(?:[\-.:]\d+)*\.?\s+[A-Z]/g)?.length ?? 0) >= 5 && !/\b(?:shall|may|must|means)\b/i.test(text);

// 库里不少段落是整页网页存下来的：前面带着下载记录（里面那句“找什么”像极了问句，语义上总排最前），字里留着 &ldquo; 这类记号。
// 2026-12-28：32 次查法条，读的人拿到的段落里常有三四成是导航栏、目录和重复的，点名的那条反倒排到 56 段以外被切掉。
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ensp: " ", emsp: " ", thinsp: " ", shy: "", sect: "§", para: "¶", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", bull: "•", middot: "·", copy: "©", times: "×", deg: "°" };
export const cleanText = (body: string) => body
  .replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]+));/gi, (all, hex, dec, name) => { if (name) return ENTITIES[name.toLowerCase()] ?? all; const n = hex ? Number.parseInt(hex, 16) : Number(dec); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all; })
  .replace(/[\u00a0\u2000-\u200a\u202f]/g, " ").replace(/[\u00ad\u200b]/g, "")
  .replace(/^\s*SOURCE: \S+\s*\n(?:[A-Z-]+: [^\n]*\n)*/, "").trim();

/** 一句规定也没有：网页导航、目录、修订记录。看两样：没有立规矩的动词，虚词又少得不像句子（条文、列举的残段虚词都在两成上下）。西班牙文的波多黎各一起算。 */
export function noRule(text: string): boolean {
  if (/\b(?:shall|must|may|means|unlawful|guilty|entitled|liable|void|punishable)\b/.test(text)) return false;
  const words = text.match(/\S+/g) ?? [];
  return words.length >= 20 && words.filter((w) => /^(?:the|a|an|to|or|by|that|this|is|are|in|for|with|from|any|not|be|been|has|have|el|la|los|las|de|del|que|en|por|una?)$/.test(w)).length < words.length * 0.13;
}

/** 同一章在库里存了好几份（佛州 718 四份、720 五份），切的位置还不一样，号对不出来：看字。六个词一串，八成五以上前面已经有了的不再要。 */
export function newOnly(): (text: string) => boolean {
  const seen = new Set<string>();
  return (text) => {
    const w = text.toLowerCase().match(/[a-z0-9]+/g) ?? [], runs: string[] = [];
    for (let i = 0; i < Math.max(1, w.length - 5); i++) runs.push(w.slice(i, i + 6).join(" "));
    if (runs.filter((x) => seen.has(x)).length >= runs.length * 0.85) return false;
    for (const x of runs) seen.add(x);
    return true;
  };
}

/** 库里有这一条本身（号后面跟着标题或正文），不只是别的条文提到它。 */
const holds = (n: string, text: string) => new RegExp(`(?<!\\b(?:s|ss|sections?|or|and|to|under|by|in|of|with)\\.?\\s*)(?<![\\w.:/-])${reText(n)}(?:\\.|\\s|, continued\\]|–|—)\\s*\\S`).test(text);

/** 读的人最多拿这么多段。联邦的几段和点名的条号先占位置，剩下的几路轮流各出一段：要丢也丢各自排在最后的。 */
export const LAW_MAX = 56;

type Passage = { url: string; text: string; head?: boolean; old?: boolean };
export type LawFound = { url: string; text: string; head?: boolean }[] & { /** 向量接口没通，只靠标题和词面找的。 */ wordsOnly?: boolean; /** 说了州但认不出：什么都没查。 */ unknownState?: boolean; /** 问法里点了名、库里却没有的条号。 */ notHeld?: string[] };

/** 找过、没找到返回空；没查成（哪一路出错而什么都没拿到）就抛错，让外面照实说“没查成”。 */
export async function searchLaw(state: string, questions: string[], { sql, request = fetch }: { sql?: ReturnType<typeof postgres>; request?: typeof fetch } = {}): Promise<LawFound> {
  if (!stateCode(state) && !NO_STATE.test(state.trim()))
    return Object.assign([{ url: "", text: `No law was searched: "${state.trim().slice(0, 60)}" is not a state or territory we recognise. Call again with its full name or two-letter code.` }], { unknownState: true });
  const code = lawCode(state);
  const asked = questions.map((q) => q.trim().slice(0, 800)).filter(Boolean).slice(0, 3);
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const url = process.env.POSTGRES_URL?.trim();
  if (!asked.length || (!sql && !url)) return [];
  const failed: string[] = [];
  const miss = (part: string) => (e: unknown): never[] => { failed.push(part); console.warn("law search part failed", part, e instanceof Error ? e.message.slice(0, 200) : "unknown"); return []; };
  // 网关的向量接口时常超过 8 秒没回（2026-12-24 线上日志半天里十几次）。再试一次，等久一点；还不成就只用不要向量的两路。
  const embed = (ms: number) => noted(request)("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: asked }), signal: AbortSignal.timeout(ms) });
  let data: { embedding: number[] }[] = [];
  try {
    if (!key) throw new Error("no gateway key");
    const res = await embed(8000).catch(() => embed(15_000));
    if (!res.ok) throw new Error(`law embed ${res.status}`);
    data = ((await res.json()) as { data: typeof data }).data;
  } catch (e) {
    miss("embedding")(e);
  }
  const conn = sql ?? (db ??= postgres(url!, { max: 1, idle_timeout: 5, prepare: false }));
  const found = new Map<string, Passage>(), fresh = newOnly();
  /** 收下了（或早就有了）返回 true；目录、导航、和前面重复的不收。 */
  const add = (r: Record<string, unknown>, head?: boolean): boolean => {
    const had = found.get(r.id as string);
    if (had) { if (head && !had.head) Object.assign(had, { head, old: true }); else if (!head) had.old = true; return true; }
    const text = cleanText(r.body as string);
    if (noRule(text) || !fresh(text)) return false;
    found.set(r.id as string, { url: r.url as string, text, ...(head ? { head } : {}) });
    return true;
  };
  // 点名的条号最先：很多段落是从条文中间切开的、没有抬头，光靠意思找不到。段首写着这个号的排前面。
  // 没说州时只查了联邦，点名的州法条没找到不算“库里没有”。
  const usToo = FEDERAL_NAMED.test(asked.slice(0, 2).join("\n")), notHeld: string[] = [];
  for (const n of sectionNumbers(asked.slice(0, 2))) {
    // “605/19” 是 605 号法的第 19 条。
    const [, act, part] = /^(\d+)\/(.+)$/.exec(n) ?? [];
    const re = whole(n), before = failed.length;
    const own = act ? `^\\s*(\\[§\\s*|Sec\\.\\s*|Section\\s+|§\\s*)${reText(part)}($|[^0-9A-Za-z.]|\\.($|[^0-9]))` : re;
    const rows = await conn`select id, url, body from fretgone.law_passage where (state = ${code} or (${usToo} and state = 'US')) and (coalesce(url, '') !~* ${BILL} or url ~* ${CODE_ANYWAY}) and (body ~ ${re} or (${Boolean(act)} and body ~ ${own} and (coalesce(url, '') || ' ' || body) ~ ${`(^|[^0-9])${reText(act ?? n)}($|[^0-9])`})) order by (body ~ ${startsHere(part ?? n)}) desc, (left(body, 90) ~ ${re} or left(body, 90) ~ ${own}) desc, id limit 24`.catch(miss(`section ${n}`));
    let kept = 0;
    for (const r of [...rows].sort((a, b) => Number(onlyContents(a.body as string)) - Number(onlyContents(b.body as string)))) if (kept < 3 && add(r, true)) kept++;
    if (failed.length === before && (code !== "US" || usToo) && !rows.some((r) => holds(part ?? n, cleanText(r.body as string)))) notHeld.push(n);
  }
  /** 每一路找到的（各自从近到远）和最多要几段。 */
  const lines: { rows: readonly Record<string, unknown>[]; most: number; head?: boolean; at?: number; took?: number }[] = [];
  // 标题一路（2026-12-24 线上罢免：读法说“没有这条法”，库里有 Bus. Orgs. Code §22.211 REMOVAL OF DIRECTOR，
  // 按全文词面它排第 60）。只看段首是条号抬头的段落，问法里的词对前 90 个字符。
  for (const q of asked.slice(0, 2)) {
    const words = headWords(q);
    if (!words.length) continue;
    const tq = words.join(" | ");
    const rows = await conn`select id, url, body from fretgone.law_passage where state = ${code} and (coalesce(url, '') !~* ${BILL} or url ~* ${CODE_ANYWAY}) and body ~ '^\\s*(Sec\\.|Section|§|[0-9])' and to_tsvector('english', left(body, 90)) @@ to_tsquery('english', ${tq}) order by ts_rank(to_tsvector('english', left(body, 90)), to_tsquery('english', ${tq})) desc, length(body) limit 16`.catch(miss("headings"));
    lines.push({ rows, most: 4, head: true });
  }
  const federal: { id: string; url: string; body: string; dist: number }[] = [];
  for (const [i, q] of asked.entries()) {
    let byVec: Record<string, unknown>[] = [];
    if (data[i]) {
      const v = data[i].embedding.slice(0, DIM), n = Math.hypot(...v) || 1;
      const vq = `[${v.map((x) => (x / n).toFixed(4)).join(",")}]`;
      byVec = await conn`select id, url, body, (v <=> ${vq}::halfvec)::float8 as dist from fretgone.law_passage where state = ${code} and (coalesce(url, '') !~* ${BILL} or url ~* ${CODE_ANYWAY}) order by v <=> ${vq}::halfvec limit 100`.catch(miss("meaning"));
      const us = await conn`select id, url, body, (v <=> ${vq}::halfvec)::float8 as dist from fretgone.law_passage where state = 'US' order by v <=> ${vq}::halfvec limit ${FEDERAL_MAX}`.catch(miss("federal"));
      federal.push(...federalPick(byVec.map((r) => r.dist as number), us as unknown as typeof federal));
    }
    // 词面一路：问题里的英文词（法条腔那种问法）用 OR 查全文；语义抓意思，词面抓条文里的原话。
    // 2026-12-22 用 200 道“已核对原句的条号能不能找回”的题测：每问取语义前 6 段 56%，前 12 段 71%，前 20 段 80%，前 30 段 84%；再补 3 段词面几乎不加分（73%）。所以取 12 段加 3 段词面，三个问法合并后更多；多取比换排序更有用。
    const words = [...new Set(q.toLowerCase().match(/[a-z]{4,}/g) ?? [])].slice(0, 24);
    let byWord: Record<string, unknown>[] = [];
    if (words.length >= 3) {
      const tq = words.join(" | ");
      byWord = await conn`select id, url, body from fretgone.law_passage where state = ${code} and (coalesce(url, '') !~* ${BILL} or url ~* ${CODE_ANYWAY}) and to_tsvector('english', body) @@ to_tsquery('english', ${tq}) order by ts_rank_cd(to_tsvector('english', body), to_tsquery('english', ${tq})) desc limit 40`.catch(miss("words"));
    }
    // 语义那一路没拿到时，词面就是主力，多取几段。
    lines.push({ rows: byVec, most: 20 }, { rows: byWord, most: byVec.length ? 3 : 20 });
  }
  const extra = [...new Map(federal.sort((a, b) => a.dist - b.dist).map((r) => [r.id, r])).values()].filter((r) => !found.has(r.id)).slice(0, FEDERAL_MAX);
  const room = LAW_MAX - extra.length - (SCOPE[code] ? 1 : 0);
  for (let more = true; more; ) {
    more = false;
    for (const l of lines) {
      if (found.size >= room || (l.took ?? 0) >= l.most) continue;
      for (l.at ??= 0; l.at < l.rows.length; ) if (add(l.rows[l.at++], l.head)) { l.took = (l.took ?? 0) + 1; more = true; break; }
    }
  }
  const out: LawFound = [...withScope(code, [...found.values()]), ...extra.map((r) => ({ url: r.url, text: cleanText(r.body) }))];
  if (notHeld.length) out.notHeld = notHeld;
  if (!out.length && failed.length) throw new Error(`law search failed: ${failed.join(", ")}`);
  if (failed.includes("embedding")) out.wordsOnly = true;
  return out;
}

/** 别的小区的章程样本（2026-12-22 jimmy：“就跟那些法律法条一样”接上）。同州几段、外州几段，一份文件最多一段，免得一家的写法占满。 */
type Sample = { name: string; state: string; kind: string; url: string; text: string; d: number };

/** 和 searchLaw 一样：向量接口没通就按词面查；什么都没拿到又有一路出错就抛错，不当成“没有”。 */
export async function searchSamples(state: string, questions: string[], { sql, request = fetch }: { sql?: ReturnType<typeof postgres>; request?: typeof fetch } = {}): Promise<Sample[] & { wordsOnly?: boolean }> {
  const asked = questions.map((q) => q.trim().slice(0, 800)).filter(Boolean).slice(0, 2);
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const url = process.env.POSTGRES_URL?.trim();
  if (!asked.length) return [];
  if (!sql && !url) throw new Error("sample search failed: no database");
  const failed: string[] = [];
  const miss = (part: string) => (e: unknown): never[] => { failed.push(part); console.warn("sample search part failed", part, e instanceof Error ? e.message.slice(0, 200) : "unknown"); return []; };
  let data: { embedding: number[] }[] = [];
  try {
    if (!key) throw new Error("no gateway key");
    const res = await noted(request)("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: asked }), signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`sample embed ${res.status}`);
    data = ((await res.json()) as { data: typeof data }).data;
  } catch (e) {
    miss("embedding")(e);
  }
  const conn = sql ?? (db ??= postgres(url!, { max: 1, idle_timeout: 5, prepare: false }));
  const code = stateCode(state);
  const best = new Map<string, Sample>();
  const add = (r: Record<string, unknown>, d: number) => {
    const had = best.get(r.doc as string);
    if (!had || d < had.d) best.set(r.doc as string, { name: r.name as string, state: r.state as string, kind: r.kind as string, url: r.url as string, text: (r.body as string).slice(0, 1600), d });
  };
  for (const [i, q] of asked.entries()) {
    if (data[i]) {
      const v = data[i].embedding.slice(0, DIM), n = Math.hypot(...v) || 1;
      const vq = `[${v.map((y) => (y / n).toFixed(4)).join(",")}]`;
      const rows = await conn`select doc, name, state, kind, url, body, (v <=> ${vq}::halfvec)::float8 as d from (
        (select * from fretgone.sample_passage where state = ${code} order by v <=> ${vq}::halfvec limit 30)
        union all (select * from fretgone.sample_passage where state <> ${code} order by v <=> ${vq}::halfvec limit 40)) t order by d`.catch(miss("meaning"));
      for (const r of rows) add(r, r.d as number);
    } else {
      const words = [...new Set(q.toLowerCase().match(/[a-z]{4,}/g) ?? [])].slice(0, 24);
      if (!words.length) continue;
      const tq = words.join(" | ");
      const rows = await conn`(select doc, name, state, kind, url, body, ts_rank_cd(to_tsvector('english', body), to_tsquery('english', ${tq})) as r from fretgone.sample_passage where state = ${code} and to_tsvector('english', body) @@ to_tsquery('english', ${tq}) order by r desc limit 30)
        union all (select doc, name, state, kind, url, body, ts_rank_cd(to_tsvector('english', body), to_tsquery('english', ${tq})) as r from fretgone.sample_passage where state <> ${code} and to_tsvector('english', body) @@ to_tsquery('english', ${tq}) order by r desc limit 40)`.catch(miss("words"));
      // 词面的分越高越像；d 是越小越近。
      for (const r of rows) add(r, 1 / (1 + Number(r.r)));
    }
  }
  const all = [...best.values()].sort((a, b) => a.d - b.d);
  const out: Sample[] & { wordsOnly?: boolean } = [...all.filter((r) => r.state === code).slice(0, 5), ...all.filter((r) => r.state !== code).slice(0, 5)];
  // 一个英文词都没有时词面查不了，那也是没查成。
  if (!out.length && failed.length) throw new Error(`sample search failed: ${failed.join(", ")}`);
  if (failed.includes("embedding")) out.wordsOnly = true;
  return out;
}

const norm = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();

/** 信里没有法律依据时，现查本州条文补一句：引的原句必须逐字在条文里，对不上就不放（2026-12-21 jimmy：现查要进功能流程）。 */
// 条文讲的是一件信里和他的话里都没有的事（投诉董事威胁的信，后面接了一条讲罚款要开会表决的法），就不附（2026-12-23 得州水压帖）。
const TOPICS = [/\bfin(es?|ed|ing)\b/i, /\bforeclos\w*|\bliens?\b/i, /\b(elect\w*|recall\w*|ballots?|prox(y|ies))\b/i, /\bsolar\b/i, /\bflags?\b/i, /\b(pools?|swimming)\b/i, /\b(rent\w*|leas(e|es|ed|ing)|tenants?)\b/i, /\bassessments?\b/i, /\binsur\w*/i];
export function offTopic(note: string, about: string): boolean {
  const quote = note.match(/"([\s\S]*)"/)?.[1] ?? note;
  const hit = TOPICS.filter((re) => re.test(quote));
  // “fine” 在日常话里多半是“还好”，只认罚款的用法。
  const words = about.replace(/\b(is|are|was|were|it'?s|be|been|seems?|looks?|works?|totally|perfectly|just) fine\b/gi, "");
  // 讲“被指控的业主”听证的条文，是给罚款、停权用的；申请被拒的信里引它，答非所问（2026-12-23，1fsl4a0 北卡 47F-3-107.1）。
  if (/\bowner charged\b|\bnotice of the (?:charge|alleged violation)\b/i.test(quote) && !/\b(fin(?:es?|ed|ing)|violat\w*|penalt\w*|suspen\w*|hearing)\b/i.test(words)) return true;
  return hit.length > 0 && !hit.some((re) => re.test(words));
}

export async function legalBasis(state: string, about: string, ask: (system: string, user: string) => Promise<string>, search: typeof searchLaw = searchLaw, kind?: unknown): Promise<string | null> {
  const found: LawFound = await search(state, [about, `${about}. What the statute requires of the association or gives the owner, any deadline, and exceptions.`]).catch(() => []);
  // 认不出州时那段是给模型的话，不是条文，不能引进信里。
  if (found.unknownState) return null;
  const passages = found.filter((p) => lawFits(p.url, kind));
  if (!passages.length) return null;
  const raw = await ask(
    'From the statute passages, pick the one sentence or clause that most directly gives this owner a right, or puts a duty or deadline on the association, for the matter described. Answer only JSON: {"cite":"the section number as written in the passage","quote":"that sentence copied exactly, at most 300 characters"}. If no passage says so plainly, answer {"cite":"","quote":""}. Skip passages that are summaries or commentary.',
    `${passages.map((p) => p.text).join("\n---\n")}\n\nState: ${state}\nMatter: ${about}`,
  ).catch(() => "");
  const j = raw.match(/\{[\s\S]*\}/)?.[0];
  if (!j) return null;
  let o: { cite?: string; quote?: string };
  try { o = JSON.parse(j); } catch { return null; }
  const quote = String(o.quote ?? "").trim().slice(0, 320);
  const cite = String(o.cite ?? "").trim().slice(0, 60);
  // 以冒号结尾的只是清单的开头，后面的内容没有了，引出来不成话。
  if (quote.length < 30 || !cite || /[:：]$/.test(quote)) return null;
  return passages.some((p) => norm(p.text).includes(norm(quote))) ? `The statute I am relying on (${cite}): "${quote}"` : null;
}
