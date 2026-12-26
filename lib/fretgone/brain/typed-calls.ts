/**
 * 模型有时不调工具，把调用写成了字：“[offer_feature: records]”（2026-12-24 线上对话 1mjph77：
 * 这串字给用户看到了，按钮也没递上）。这里认出来：字拿掉，功能编号交给调用方照样递上。
 */
const TYPED = /[ \t]*[`[【]*\boffer_feature\b[ \t]*(?:[:：]|\()[ \t]*(?:\{[ \t]*)?(?:["']?id["']?[ \t]*[=:][ \t]*)?["']?([a-z0-9]+(?:-[a-z0-9]+)*(?:["']?[ \t]*,[ \t]*["']?[a-z0-9]+(?:-[a-z0-9]+)*)*)["']?[ \t]*\}?[ \t]*\)?[\]】`]*/gi;

/** 另一种写法：“[Offer: before-you-buy, "Get the HOA's answers before you buy"]”（2026-12-26 线上）。只认带连字号的编号，或后面跟着引号标题的，免得把信里要填的“[Offer: amount]”当成它。 */
const BRACKET = /[ \t]*\[\s*offer(?:ed)?\s*:\s*(?:([a-z0-9]+(?:-[a-z0-9]+)+)\b[^\]\n]*|([a-z0-9]+)\s*,\s*["“][^\]\n]*)\]/gi;

/** 连着三行以上的空行（模型在信前后常这么留）收成一行。每一轮回话都从这里过。 */
const BLANKS = /\n(?:[ \t]*\n){3,}/g;

export function typedOffers(said: string): { text: string; ids: string[] } {
  const ids: string[] = [];
  const cut = said.replace(TYPED, (_, list: string) => {
    ids.push(...list.split(",").map((x) => x.replace(/["' \t]/g, "").toLowerCase()));
    return "";
  }).replace(BRACKET, (_, a?: string, b?: string) => {
    ids.push((a ?? b ?? "").toLowerCase());
    return "";
  });
  if (!ids.length) return { text: said.replace(BLANKS, "\n\n"), ids };
  return { text: cut.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim(), ids: [...new Set(ids)] };
}

/** 边写边送的那一段：只拿掉这串字，前后的空行照旧。 */
export const unTyped = (piece: string) => piece.replace(TYPED, "").replace(BRACKET, "");
