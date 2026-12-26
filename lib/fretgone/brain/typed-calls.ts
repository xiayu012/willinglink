import { featureById } from "@/lib/fretgone/features/registry";
/**
 * 模型有时不调工具，把调用写成了字：“[offer_feature: records]”（2026-12-24 线上对话 1mjph77：
 * 这串字给用户看到了，按钮也没递上）。这里认出来：字拿掉，功能编号交给调用方照样递上。
 */
const TYPED = /[ \t]*[`[【]*\boffer_feature\b[ \t]*(?:[:：]|\()[ \t]*(?:\{[ \t]*)?(?:["']?id["']?[ \t]*[=:][ \t]*)?["']?([a-z0-9]+(?:-[a-z0-9]+)*(?:["']?[ \t]*,[ \t]*["']?[a-z0-9]+(?:-[a-z0-9]+)*)*)["']?[ \t]*\}?[ \t]*\)?[\]】`]*/gi;

/** 另一种写法：“[Offer: before-you-buy, "Get the HOA's answers before you buy"]”（2026-12-26 线上）。只认带连字号的编号，或后面跟着引号标题的，免得把信里要填的“[Offer: amount]”当成它。 */
const BRACKET = /[ \t]*\[\s*offer(?:ed)?\s*:\s*(?:([a-z0-9]+(?:-[a-z0-9]+)+)\b[^\]\n]*|([a-z0-9]+)\s*,\s*["“][^\]\n]*)\]/gi;

/** 连着三行以上的空行（模型在信前后常这么留）收成一行。每一轮回话都从这里过。 */
const BLANKS = /\n(?:[ \t]*\n){3,}/g;

// 内部叫法露给了用户（2026-12-26 读帖一号 1–50 条：功能编号 10 条、“库／法条库” 6 条）。代码换成人话。
/** “the fell-on-mine letter”“a tow-notice in your cart” 换成卡片标题；括号里的编号（“（account-dispute）”）直接拿掉。
 *  只认带连字号、确实是功能编号的；正文里的 “the new-owner packet” 这类照旧。 */
const AS_NAME = /\b(the|a|an)\s+([a-z]+(?:-[a-z]+)+)(?:\s+(?:letters?|tool|step|request|feature)(?=\s+in your cart\b)|(\s+(?:letters?|tool|step|request|feature)\b)|(?=\s+in your cart\b))/gi;
const IN_PARENS = /[（(]\s*([a-z]+(?:-[a-z]+)+)\s*(?:[)）]|[，,]\s*)/g;

export function plainWords(said: string): string {
  return said
    .replace(AS_NAME, (all, article: string, id: string, what: string) => {
      const f = featureById(id.toLowerCase());
      if (!f) return all;
      // 放进车里那句：标题本身就是名字，后面的 “letter / tool” 不要了。
      return what ? `${/^an?$/i.test(article) ? "the" : article} "${f.title}"${what}` : `"${f.title}"`;
    })
    .replace(IN_PARENS, (all, id: string) => (featureById(id) ? (/[)）]$/.test(all) ? "" : "（") : all))
    .replace(/\b(?:a )?(?:shop tool|tool in our shop)\b/gi, "a ready-made letter")
    .replace(/\b([Nn])one of our features\b/g, "$1one of our ready-made letters")
    .replace(/(["」”])[ \t]*功能(?=放进|加进)/g, "$1")
    .replace(/\bwhich I read in our library\b/gi, "which I read")
    .replace(/\bas read in our library\b/gi, "as I read it")
    .replace(/\b(statutes?|law) (?:in|from) our library\b/gi, "$1 I read")
    .replace(/\bour ((?:[A-Z][a-z]+ ){0,2})library\b/g, "the $1law text I read")
    .replace(/来自我们的(?:法条库|资料库)/g, "来自我读到的法条")
    .replace(/我们库里的/g, "我读到的")
    .replace(/(?:我们的)?法条库/g, "法条原文");
}

export function typedOffers(said: string): { text: string; ids: string[] } {
  const ids: string[] = [];
  const cut = plainWords(said).replace(TYPED, (_, list: string) => {
    ids.push(...list.split(",").map((x) => x.replace(/["' \t]/g, "").toLowerCase()));
    return "";
  }).replace(BRACKET, (_, a?: string, b?: string) => {
    ids.push((a ?? b ?? "").toLowerCase());
    return "";
  });
  if (!ids.length) return { text: plainWords(said).replace(BLANKS, "\n\n"), ids };
  return { text: cut.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim(), ids: [...new Set(ids)] };
}

/** 边写边送的那一段：只拿掉这串字，前后的空行照旧。 */
export const unTyped = (piece: string) => piece.replace(TYPED, "").replace(BRACKET, "");
