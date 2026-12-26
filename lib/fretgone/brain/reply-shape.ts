// 回话成品结构上的毛病，代码能认出来的几类（2026-12-26 jimmy 让分身专管改回答的代码）。
// 只认结构，不评内容。scripts/check-reply-shape.ts 拿它扫一批回话。
import { sentences } from "./cited";

export type Flaw = { kind: "headless" | "bare-list" | "empty-lead" | "marker" | "repeat" | "gap" | "debris"; at: string };

const LIST = /^\s*(?:[-•*]|\d{1,2}[.)、])\s+/;
const HEAD = /^\s*(?:#{1,6}\s|\*\*[^*\n]+\*\*:?\s*$)/;
/** 开口就指着一样读者还没见到的东西。“It depends / It's …” 这类虚指不算。 */
const HEADLESS = /^[\s*_>"“]*(?:(?:It|They)\s+(?:also\s+|then\s+|both\s+)?(?:asks?|sends?|goes|writes?|tells?|quotes?|cites?|demands?|requests?|names?|notes?|sets?)\b|(?:它|这封信|这两封信)(?:还|也)?(?:会|要求|请|引|写|列|告诉))/;
const MARKERS = /\[\s*(?:offer_feature|offer(?:ed)?\s*[:：]|From our system|system|tool)|\boffer_feature\b|\b(?:read_law|search_web|open_page|update_case_file|read_my_documents|save_move|recall_moves|search_project)\b|<\/?[a-z_]+>|\bundefined\b|\[object /i;
/** 删句子、删条号留下的碎渣。 */
const DEBRIS = /\(\s*\)|（\s*）|(?<=\S) +[,.;](?=\s|$)|[，,]{2,}|。。|(?<!\.)\.\.(?!\.)|[（(]\s*[,;，；]|\b(?:the|a) the\b|^\s*(?:[-•*]|\d{1,2}[.)])\s*$/m;

const key = (s: string) => s.toLowerCase().replace(LIST, "").replace(/[\s*_"“”'’.,:;!?，。：；！？]+/g, "");

export function flaws(reply: string): Flaw[] {
  const out: Flaw[] = [];
  const add = (kind: Flaw["kind"], at: string) => out.push({ kind, at: at.trim().slice(0, 140) });
  const lines = reply.split("\n");
  const filled = lines.filter((l) => l.trim());
  // 没头的“它”：回话第一句，或小标题下面第一句。
  filled.forEach((l, i) => { if ((i === 0 || HEAD.test(filled[i - 1])) && HEADLESS.test(l)) add("headless", l); });
  // 清单没领头：回话一上来就是清单。
  if (filled.length && LIST.test(filled[0])) add("bare-list", filled[0]);
  // 领头没清单：以冒号收尾，后面什么也没有，或隔开后是一段不相干的话（清单、引文、信、缩进都算有下文）。
  lines.forEach((l, i) => {
    if (!/[:：]\s*\**\s*$/.test(l)) return;
    const next = lines.slice(i + 1).find((x) => x.trim());
    if (next === undefined || HEAD.test(next)) add("empty-lead", l);
  });
  for (const l of lines) {
    const m = l.match(MARKERS);
    if (m) add("marker", l);
  }
  // 重复：同一段或同一长句出现两遍。
  const seen = new Set<string>();
  for (const u of lines.flatMap((l) => sentences(l))) {
    const k = key(u);
    if (k.length < (/[\u4e00-\u9fff]/.test(k) ? 14 : 40)) continue;
    if (seen.has(k)) add("repeat", u);
    seen.add(k);
  }
  if (/\n[ \t]*\n[ \t]*\n[ \t]*\n/.test(reply) || /^\s*\n\s*\n/.test(reply)) add("gap", "blank lines");
  for (const l of lines) if (DEBRIS.test(l)) add("debris", l);
  return out;
}
