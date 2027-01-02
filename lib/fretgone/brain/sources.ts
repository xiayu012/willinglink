// 回话下面的“依据”（jimmy 2026-12-31：像 AI 搜索那样摆出处，让人看得出可以查验）。只收这一回真查过、回话或信里真引了的：
// 条号对得上读过的那一段，或网址本身就写在回话里。对不上的不摆；网址一律用代码读到的那个，不拼不猜。
import { createHmac } from "node:crypto";
import { citations, type Ref, sentences } from "./cited";
import { cleanText, sectionAt, source, startsHere } from "./law-search";

/** passage：点开那一行看到的一小段原文（法条、网页、社区帖子都行），没有就只给链接。
 *  sig：这一条是我们给出的；分享页、转手页只认带对签名的（不替人挂外链）。 */
export type Source = { name: string; where: string; url: string; passage?: string; sig?: string };
/** 这一回读到的一样东西。law 法条段落，table 核对过的结论表，page 打开过的网页，search 搜到的网址。 */
export type Seen = { kind: "law" | "table" | "page" | "search"; url: string; text?: string };

const MOST = 6;

export const GONE = "[…]";
/** 邮箱、电话、门牌号加街名、协会链接：认得出样子的直接抹。页面在我们的网址上，也不替人挂外链。 */
export const scrubShapes = (v: string) => v
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, GONE)
  .replace(/(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.-])\d{3}[\s.-]?\d{4}(?!\d)/g, GONE)
  .replace(/\b\d{1,6}\s+(?:[A-Z][\w'’.-]*\s+){1,4}(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Dr|Drive|Ln|Lane|Ct|Court|Way|Pl|Place|Cir|Circle|Ter|Terrace|Pkwy|Trail)\b\.?/g, GONE);

/** 网址里成对的括号算网址的一部分（…_(hoa)），在第一个右括号截断会认不出来、还在正文里剩半个括号。 */
export const URL_IN = String.raw`https?:\/\/(?:[^\s<>"'（）()\]]|\([^\s<>"'()]*\))+`;
const web = (url: string) => /^https?:\/\/[^\s"'<>]+$/i.test(url);
export const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
// hopb.co 网址末尾的章节编号不算法名（“… Condominium Act 33 1201”）。
const where = (url: string) => { const law = source(url); return law === url ? host(url) : law.replace(/(?<=\b(?:Act|Code|Law)) \d+ \d+$/, ""); };
const esc = (n: string) => n.replace(/[.\/]/g, "\\$&").replace(/-/g, "[-–‑]");

/** 结论表给过的那几条（law-table.ts line）：只收“有”的。 */
export const tableSeen = (text: string): Seen[] => [...text.matchAll(/: FOUND, ([\s\S]*?) (https?:\/\/\S+) Checked /g)].map((m) => ({ kind: "table" as const, url: m[2], text: m[1] }));

/** 这个条号是哪一份：段首就是它 → 网址里写着它 → 段里从它起头 → 结论表记的就是它 → 打开过的网页里标着它。别处只是提到的不算。 */
function holding(ref: Ref, seen: Seen[]): Seen | undefined {
  const n = esc(ref.num);
  const head = new RegExp(ref.chapter ? `^${n}(?:[.\\-:]|$)` : `^${n}$`, "i");
  const inUrl = new RegExp(`(?<![\\d.\\-])0*${n}(?![\\dA-Za-z]|[.\\-]\\d)`, "i");
  const starts = new RegExp(ref.chapter ? `(?:Chapter|CHAPTER)\\s+${n}(?![\\dA-Za-z])` : startsHere(ref.num), ref.chapter ? "" : "i");
  const named = new RegExp(`(?<![\\d.\\-:])${n}(?![\\dA-Za-z]|[.\\-:]\\d)`, "i");
  const text = (x: Seen) => x.text ?? "";
  const read = seen.filter((x) => x.kind !== "search");
  return (
    read.find((x) => x.kind === "law" && head.test(sectionAt(text(x)) ?? "")) ??
    (ref.num.length >= 3 ? read.find((x) => inUrl.test(x.url.replace(/^https?:\/\/[^/]+/, ""))) : undefined) ??
    read.find((x) => starts.test(text(x))) ??
    read.find((x) => x.kind === "table" && named.test(text(x))) ??
    (ref.num.length >= 4 ? read.find((x) => x.kind === "page" && named.test(text(x))) : undefined)
  );
}

const plainUrl = (url: string) => url.replace(/[.,;:)\]。，；）]+$/, "").replace(/\/$/, "");

const PIECE = 480;
const wordsOf = (v: string) => new Set(v.toLowerCase().match(/[a-z]{4,}/g) ?? []);

/** 用到的那一小段：只从代码读到的条文、网页里截（结论表是我们自己的记录，不给人看）。
 *  从引的那一条起头，挑和引它的那句话字面最接近的几句；一样近就取开头。ref 空着是回话里直接摆的链接：网页里对不上几个字就不摘。 */
function excerpt(texts: Seen[], ref: Ref | undefined, said: string): string {
  const want = wordsOf(said);
  let best = "", score = ref ? -1 : 2;
  for (const x of texts) {
    let text = cleanText(x.text ?? "");
    if (ref) {
      const head = sectionAt(text)?.toLowerCase() === ref.num.toLowerCase();
      const at = head ? 0 : text.search(new RegExp(startsHere(ref.num), "i"));
      const named = at >= 0 ? at : text.search(new RegExp(`(?<![\\d.\\-:])${esc(ref.num)}(?![\\dA-Za-z]|[.\\-:]\\d)`, "i"));
      if (named < 0) continue;
      text = text.slice(named, named + 6000);
    }
    const parts = sentences(text.replace(/https?:\/\/\S+/g, "").replace(/[ \t]+/g, " ").replace(/ ?\n\s*/g, "\n"));
    for (let i = 0; i < parts.length; i++) {
      let piece = "", j = i;
      while (j < parts.length && (piece + parts[j]).length <= PIECE) piece += parts[j++];
      if (!piece) piece = `${parts[i].slice(0, PIECE).replace(/\s+\S*$/, "")} …`;
      const got = [...wordsOf(piece)].filter((w) => want.has(w)).length;
      if (got <= score) continue;
      score = got;
      best = `${i ? "… " : ""}${piece.trim()}${j > i && j < parts.length ? " …" : ""}`;
    }
  }
  // 网页可能是任何人的：邮箱、电话、门牌照样抹掉。
  return scrubShapes(best);
}

/** said：他看到的回话和信。 */
export function pickSources(seen: Seen[], said: string, most = MOST): Source[] {
  const usable = seen.filter((x) => web(x.url));
  // 一个条号一行（一整章在一个网址上的也分开列，各看各的那一段）。
  const out = new Map<string, Source>();
  const add = (url: string, name: string, ref: Ref | undefined, sentence: string) => {
    const key = plainUrl(url), id = `${key}\n${name}`;
    if (out.has(id)) return;
    const passage = excerpt(usable.filter((x) => (x.kind === "law" || x.kind === "page") && plainUrl(x.url) === key), ref, sentence);
    const at = where(url);
    out.set(id, { name, where: at === name ? "" : at, url, ...(passage ? { passage } : {}) });
  };
  const all = sentences(said);
  for (const sentence of all) for (const ref of citations(sentence)) {
    const got = holding(ref, usable);
    if (got) add(got.url, ref.chapter ? `Chapter ${ref.num}` : `§ ${ref.num}`, ref, sentence);
  }
  // 回话里自己摆出来的链接：是这一回读到过的那个网址才算。
  for (const m of said.matchAll(new RegExp(String.raw`(?:\[([^\]\n]+)\]\()?(${URL_IN})`, "g"))) {
    const url = plainUrl(m[2]), got = usable.find((x) => plainUrl(x.url) === url);
    if (got && ![...out.values()].some((x) => plainUrl(x.url) === url)) add(got.url, m[1] && !/^https?:|^\d+$/.test(m[1]) ? m[1].trim().slice(0, 60) : host(got.url), undefined, all.find((x) => x.includes(m[2])) ?? "");
  }
  return [...out.values()].slice(0, most);
}

// 密钥只在服务器上。
const key = () => process.env.FEATURE_PIPELINE_SECRET?.trim() || process.env.POSTGRES_URL?.trim() || "x";
const bare = (s: Source): Source => ({ name: s.name, where: s.where, url: s.url, ...(s.passage ? { passage: s.passage } : {}) });
const sign = (s: Source) => createHmac("sha256", key()).update(JSON.stringify(["source", s.name, s.where, s.url, ...(s.passage ? [s.passage] : [])])).digest("base64url").slice(0, 22);
export const signed = (list: Source[]): Source[] => list.map((s) => ({ ...bare(s), sig: sign(s) }));

/** 页面交回来的：只留我们签过的，重复的去掉。 */
export function checkedSources(raw: unknown, most = 14): Source[] {
  const list = (Array.isArray(raw) ? raw.slice(0, 40) : []) as Partial<Source>[];
  const out = new Map<string, Source>();
  for (const s of list) {
    if (!s || typeof s.url !== "string" || typeof s.name !== "string" || typeof s.where !== "string" || !web(s.url)) continue;
    if (s.passage !== undefined && typeof s.passage !== "string") continue;
    const it = bare(s as Source);
    if (s.sig === sign(it)) out.set(`${it.url}\n${it.name}`, it);
  }
  return [...out.values()].slice(0, most);
}
