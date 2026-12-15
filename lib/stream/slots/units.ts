// 把一句提示词机械地拆成"料"（老板说的一个个事物）：先按逗号切段，段里再按连接词切开。
// 例："a girl with pink hair wearing a red dress in a bamboo forest, film photo"
//   → a girl | pink hair (with) | a red dress (wearing) | a bamboo forest (in) | film photo
// 不理解内容、不起名字，只用连接词这种语法上的位置。每个料带着它前面的连接词（它出现的位置），
// 后面找槽位时，"同一个位置上能互相替换的料"就是一个槽位。

const WEIGHT = /[()[\]{}]|:\s*\d+(\.\d+)?/g;
const SEP = /[,;\n|]+/;
const CONNECTOR =
  /\s+\b(with|wearing|in|on|at|holding|and|by|under|over|near|behind|inside|of|from|as|against|beside|through|into|during|while|featuring|surrounded by)\b\s+/i;

export type Unit = {
  /** 统一小写、去权重符号后的料 */
  text: string;
  /** 它前面的连接词；段首是 "^"（第一段）或 ","（后面的段） */
  ctx: string;
};

function clean(s: string): string {
  return s.replace(WEIGHT, "").replace(/\s+/g, " ").trim().toLowerCase();
}

export function unitsOf(prompt: string): Unit[] {
  const out: Unit[] = [];
  const seen = new Set<string>();
  prompt.split(SEP).forEach((seg, si) => {
    const parts = seg.split(CONNECTOR);
    // split 带捕获组：[文字, 连接词, 文字, 连接词, ...]
    let ctx = si === 0 ? "^" : ",";
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 1) {
        ctx = parts[i].toLowerCase();
        continue;
      }
      const text = clean(parts[i]).replace(/^(a|an|the)\s+/, "");
      if (text.length < 3 || text.length > 50 || seen.has(text)) {
        continue;
      }
      seen.add(text);
      out.push({ text, ctx });
    }
  });
  return out;
}

/** 在原句里把一个料换成另一个（不分大小写，只换第一次出现）。找不到就加在句尾。 */
export function replaceUnit(prompt: string, from: string, to: string): string {
  const esc = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b${esc}\\b`, "i");
  return re.test(prompt) ? prompt.replace(re, to) : `${prompt}, ${to}`;
}
