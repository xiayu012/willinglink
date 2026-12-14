// 把一句真实的提示词拆成一个个"料"（短语）。只做机械拆分：按逗号切、去权重标记、统一小写。
// 不理解内容，不起名字。

const WEIGHT = /[()[\]{}]|:\s*\d+(\.\d+)?/g;

export function splitPhrases(prompt: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of prompt.split(/[,;\n]+/)) {
    const phrase = raw.replace(WEIGHT, "").replace(/\s+/g, " ").trim().toLowerCase();
    if (phrase.length < 3 || phrase.length > 60 || seen.has(phrase)) {
      continue;
    }
    seen.add(phrase);
    out.push(phrase);
  }
  return out;
}
