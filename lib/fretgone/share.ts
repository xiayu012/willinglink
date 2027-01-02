// 把一段聊天分享给邻居（jimmy 2026-12-31：像 ChatGPT 的分享页；链接一点就能复制，抹名字在后面做）。
// 分享出去的是：一句标题、到此为止的来往（jimmy 2026-12-31：像别的 AI 应用，聊到一半分享给人看）、回话引过的出处链接（查资料的记录、法条原文不出去）。写的信不出去。
// 邮箱、电话、门牌由代码抹掉；人名、协会名这些由小模型抄出原样的字，代码照着抹。抹完才发得出去。
// 存在 funnel_event：flow='share'，ref 是链接里的串，step 是 making / made / failed / open / asked，vid 是那个浏览器：一个链接带来多少人数得出来。
import type { gateway } from "./brain/gateway";
import { HELPER_MODEL } from "./brain/engine";
import { checkedSources, type Source } from "./brain/sources";

export type Shared = { zh: boolean; title: string; text: string; sources?: Source[] };
export const GONE = "[…]";

const clean = (v: unknown, most: number) => String(v ?? "").replace(/\r\n?/g, "\n").trim().slice(0, most);
/** 邮箱、电话、门牌号加街名、协会链接：认得出样子的直接抹。页面在我们的网址上，也不替人挂外链。 */
export const scrubShapes = (v: string) => v
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, GONE)
  .replace(/(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.-])\d{3}[\s.-]?\d{4}(?!\d)/g, GONE)
  .replace(/\b\d{1,6}\s+(?:[A-Z][\w'’.-]*\s+){1,4}(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Dr|Drive|Ln|Lane|Ct|Court|Way|Pl|Place|Cir|Circle|Ter|Terrace|Pkwy|Trail)\b\.?/g, GONE);
// 出处链接（正文里的 [名字](https://…)、[1] https://… 那几行）和政府网站的链接照留，分享页上能点开（页面不进搜索引擎）；别处夹的链接只留站名。
const noLinks = (v: string) => v.replace(/https?:\/\/\S+/g, (url, at: number) => {
  if (url.startsWith("https://") && /(?:\]\(|(?:^|\n)\[\d{1,2}\] )$/.test(v.slice(0, at))) return url;
  try { const u = new URL(url); return u.protocol === "https:" && u.hostname.endsWith(".gov") ? url : u.hostname.replace(/^www\./, ""); } catch { return ""; }
}).replace(/(?<!\/)\bwww\.\S+/g, "");

export function cleanShared(raw: unknown): Shared | undefined {
  const r = (raw ?? {}) as Partial<Shared>;
  const text = noLinks(clean(r.text, 24_000));
  if (text.length < 40) return undefined;
  const sources = checkedSources(r.sources);
  return { zh: r.zh === true, title: noLinks(clean(r.title, 140).replace(/\n/g, " ")), text, ...(sources.length ? { sources } : {}) };
}

const ASK = 'Someone wants to share the CHAT below publicly. List every string in it that could identify a person or their home: people\'s names, the association\'s or community\'s name, street addresses, unit or lot numbers, case or account numbers, license plates. Copy each exactly as written. Do not list states, laws, or general words. Then write a short title for the chat that names none of them, in the language of the chat. Reply as JSON: {"private":["..."],"title":"..."}';

/** checked=false：没问成模型，只抹了认得出样子的那几样，不能拿去公开。 */
export async function redact(call: typeof gateway, chat: string): Promise<{ title: string; text: string; checked: boolean }> {
  const content = `CHAT:\n${clean(chat, 24_000)}\n\n${ASK}`;
  const r = await call({ model: HELPER_MODEL, why: "share", system: "", note: "", messages: [{ role: "user", content }], tools: [], json: true, effort: "low", timeout: 20_000, maxTokens: 3000 }).catch(() => null);
  let title = "", names: string[] = [], checked = false;
  try {
    const raw = r?.message.content ?? "", got = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as { private?: unknown; title?: unknown };
    if (Array.isArray(got.private)) { names = got.private.map(String).filter((x) => x.trim().length > 1); checked = true; title = String(got.title ?? ""); }
  } catch {}
  // “Sunny Oaks HOA” 抄出来了，别处单写 “Sunny Oaks” 的也要抹（2026-12-31 线上试出来的漏）。
  names = [...new Set(names.flatMap((x) => [x, x.replace(/\s+(?:HOA|Homeowners?'? Association|(?:Condo(?:minium)? )?Association|Community)\.?$/i, "")]))].filter((x) => x.trim().length > 1);
  // 长的先抹，免得短的把长的切碎。
  const hide = (v: string) => names.sort((a, b) => b.length - a.length).reduce((out, x) => out.split(x).join(GONE), scrubShapes(v));
  return { title: noLinks(hide(clean(title, 140))), text: noLinks(hide(clean(chat, 24_000))), checked };
}
