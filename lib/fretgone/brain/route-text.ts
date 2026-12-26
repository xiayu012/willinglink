/**
 * 读帖时写下的走法（研究库 post_chain）变成网站 AI 可以参考的几行字（2026-12-26 jimmy：把一件事前前后后的流程积累成固定的知识资产）。
 * 库是给模型看的，所以这里拿掉：条号（没核过原文，法条只走 read_law）、认得出人的东西（人名、小区名、金额、日期、任何数字）、
 * 读帖人自己的备注（“本帖没读”“评论称”）。gap、card 不取。law 栏不抄进文字，原样另给一份，由 route-law.ts 认成条号去对法条库。
 */
export type Step = { from?: string; to?: string; asks?: string; then?: string; law?: string };

const KEPT = new Set(("I A HOA HOAs HO CC CCR CCRs R Rs ADR IDR ARC ACC PM CAI EV FHA ADA HUD DOJ LLC CPA RV AC HVAC TV PDF USPS Zoom Airbnb POA COA" +
  " The This That If No Yes Ask Send Get Then And Or But Board Owner Owners Neighbor Manager Court").split(" "));
const CJK = /[\u4e00-\u9fff]/;
const CITES = [
  /\b\d+\s+ILCS\s+[\d/.\-]+/g,
  /(?:\b(?:[A-Z][A-Za-z.]{0,8}\s){0,3})?(?:\b(?:Stat|Code|Civ|RCW|NRS|ORS|MCA|SDCL|ILCS|ARS|NCGS|Sec|Section)\b|A\.R\.S\.|G\.L\.|N\.C\.G\.S\.|§+)\.?\s*(?:§+\s*)?\d[\w.\-:/]*(?:\([\w]+\))*/g,
  /§+/g,
  /\b\d+[A-Z]?(?:[.\-:]\d+[A-Z]?)+(?:\([\w]+\))*/g,
];
const NOTE = /本帖|原帖|发帖|楼主|评论|未读|没读|没核|未核/;

export function clean(raw: string): string {
  const zh = CJK.test(raw);
  let s = String(raw ?? "").replace(/https?:\/\/\S+|www\.\S+|[\w.+-]+@[\w-]+\.\w+|\(?\b\d{3}\)?[ .-]?\d{3}[ .-]\d{4}\b/g, "");
  // 备注：先整个括号，再整个分句。
  s = s.replace(/[（(][^（()）]*[）)]/g, (m) => (NOTE.test(m) ? "" : m));
  s = s.split(/(?<=[，,；;。])/).filter((c) => !NOTE.test(c)).join("");
  for (const re of CITES) s = s.replace(re, "");
  s = s.replace(/\$\s?\d[\d,.]*[kKmM]?|\d[\d,.]*\s?(?:美元|刀)/g, zh ? "那笔钱" : "the amount").replace(/\d[\d,.]*/g, zh ? "几" : "N");
  // 专名：中文里出现的大写英文词、英文里句中的大写词。
  if (zh) s = s.replace(/\b[A-Z][A-Za-z'’]*(?:[ -][A-Z][A-Za-z'’]*)*/g, (m) => (m.split(/[ -]/).every((w) => KEPT.has(w)) ? m : "某某"));
  else s = s.replace(/(?<=[a-z,;:'’)] )[A-Z][a-z'’]+(?: [A-Z][a-z'’]+)*/g, (m) => (m.split(" ").every((w) => KEPT.has(w)) ? m : "X"));
  return s.replace(/[（(]\s*[）)]/g, "").replace(/[ \t]{2,}/g, " ").replace(/^[\s，,；;：:]+|[\s，,；;：:]+$/g, "").trim();
}

/** 一件事的走法：几行“谁→谁：要什么；然后：…”。不够两步、或本来就没有纠纷的，不收。 */
export function routeText(endsWhen: string, steps: Step[]): { endsWhen: string; steps: string; laws: string[] } | undefined {
  if (!endsWhen?.trim() || /经验帖|无具体纠纷|非纠纷/.test(endsWhen) || !Array.isArray(steps)) return;
  const lines = steps.flatMap((x) => {
    const asks = clean(x.asks ?? "");
    if (!asks) return [];
    const then = clean(x.then ?? "");
    return [{ line: `${clean(x.from ?? "") || "业主"}→${clean(x.to ?? "") || "对方"}：${asks}${then ? `；然后：${then}` : ""}`, law: x.law ?? "" }];
  });
  const end = clean(endsWhen);
  return lines.length >= 2 && end ? { endsWhen: end, steps: lines.map((l) => l.line).join("\n"), laws: lines.map((l) => l.law) } : undefined;
}
