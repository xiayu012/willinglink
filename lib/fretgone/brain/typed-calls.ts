/**
 * 模型有时不调工具，把调用写成了字：“[offer_feature: records]”（2026-12-24 线上对话 1mjph77：
 * 这串字给用户看到了，按钮也没递上）。这里认出来：字拿掉，功能编号交给调用方照样递上。
 */
const TYPED = /[ \t]*[`[【]*\boffer_feature\b[ \t]*(?:[:：]|\()[ \t]*(?:\{[ \t]*)?(?:["']?id["']?[ \t]*[=:][ \t]*)?["']?([a-z0-9]+(?:-[a-z0-9]+)*(?:["']?[ \t]*,[ \t]*["']?[a-z0-9]+(?:-[a-z0-9]+)*)*)["']?[ \t]*\}?[ \t]*\)?[\]】`]*/gi;

export function typedOffers(said: string): { text: string; ids: string[] } {
  const ids: string[] = [];
  const cut = said.replace(TYPED, (_, list: string) => {
    ids.push(...list.split(",").map((x) => x.replace(/["' \t]/g, "").toLowerCase()));
    return "";
  });
  if (!ids.length) return { text: said, ids };
  return { text: cut.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim(), ids: [...new Set(ids)] };
}

/** 边写边送的那一段：只拿掉这串字，前后的空行照旧。 */
export const unTyped = (piece: string) => piece.replace(TYPED, "");
