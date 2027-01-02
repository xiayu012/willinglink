// 回话下面的“依据”（jimmy 2026-12-31：像 AI 搜索那样摆出处，让人看得出可以查验）。只收这一回真查过、回话或信里真引了的：
// 条号对得上读过的那一段，或网址本身就写在回话里。对不上的不摆；网址一律用代码读到的那个，不拼不猜。
import { createHmac } from "node:crypto";
import { citations, type Ref, sentences } from "./cited";
import { sectionAt, source, startsHere } from "./law-search";

/** sig：这一条是我们给出的；分享页、转手页只认带对签名的（不替人挂外链）。 */
export type Source = { name: string; where: string; url: string; sig?: string };
/** 这一回读到的一样东西。law 法条段落，table 核对过的结论表，page 打开过的网页，search 搜到的网址。 */
export type Seen = { kind: "law" | "table" | "page" | "search"; url: string; text?: string };

const MOST = 6;

const web = (url: string) => /^https?:\/\/[^\s"'<>]+$/i.test(url);
export const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const where = (url: string) => { const law = source(url); return law === url ? host(url) : law; };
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

/** said：他看到的回话和信。 */
export function pickSources(seen: Seen[], said: string, most = MOST): Source[] {
  const usable = seen.filter((x) => web(x.url));
  const out = new Map<string, { names: string[]; url: string }>();
  const add = (url: string, name: string) => {
    const had = out.get(plainUrl(url));
    if (!had) out.set(plainUrl(url), { names: [name], url });
    else if (had.names.length < 3 && !had.names.includes(name)) had.names.push(name);
  };
  for (const ref of sentences(said).flatMap((s) => citations(s))) {
    const got = holding(ref, usable);
    if (got) add(got.url, ref.chapter ? `Chapter ${ref.num}` : `§ ${ref.num}`);
  }
  // 回话里自己摆出来的链接：是这一回读到过的那个网址才算。
  for (const m of said.matchAll(/(?:\[([^\]\n]+)\]\()?(https?:\/\/[^\s<>"'）)\]]+)/g)) {
    const url = plainUrl(m[2]), got = usable.find((x) => plainUrl(x.url) === url);
    if (got && !out.has(url)) add(got.url, m[1] && !/^https?:|^\d+$/.test(m[1]) ? m[1].trim().slice(0, 60) : host(got.url));
  }
  return [...out.values()].slice(0, most).map(({ names, url }) => {
    const name = names.join(", "), at = where(url);
    return { name, where: at === name ? "" : at, url };
  });
}

// 密钥只在服务器上。
const key = () => process.env.FEATURE_PIPELINE_SECRET?.trim() || process.env.POSTGRES_URL?.trim() || "x";
const sign = (s: Source) => createHmac("sha256", key()).update(JSON.stringify(["source", s.name, s.where, s.url])).digest("base64url").slice(0, 22);
export const signed = (list: Source[]): Source[] => list.map((s) => ({ name: s.name, where: s.where, url: s.url, sig: sign(s) }));

/** 页面交回来的：只留我们签过的，重复的去掉。 */
export function checkedSources(raw: unknown, most = 8): Source[] {
  const list = (Array.isArray(raw) ? raw.slice(0, 40) : []) as Partial<Source>[];
  const out = new Map<string, Source>();
  for (const s of list) {
    if (!s || typeof s.url !== "string" || typeof s.name !== "string" || typeof s.where !== "string" || !web(s.url)) continue;
    const it = { name: s.name, where: s.where, url: s.url };
    if (s.sig === sign(it)) out.set(it.url, it);
  }
  return [...out.values()].slice(0, most);
}
