// “寄出前请核对信里这几句”这张清单要跟信框里的字对得上（页面和服务器都用，不引别的东西）。
// 信框里的信经过收拾（补日期、删可有可无的空），原句变了一点就从清单上掉了。

const words = (s: string) => new Set(s.toLowerCase().replace(/\[[^\]\n]*\]/g, " ").match(/[a-z0-9$,.']{2,}|[\u4e00-\u9fff]/g)?.map((w) => w.replace(/[.,]+$/, "")) ?? []);
const pieces = (body: string) => body.split("\n").flatMap((l) => l.split(/(?<=[。！？])|(?<=[.!?])[ \t]+/)).map((s) => s.replace(/^[ \t>]*(?:[-•]|\d+[.)])[ \t]+/, "").trim()).filter(Boolean);

/** 清单上的每一句换成信里现在的写法；信里实在没有这句了才拿掉。 */
export function linesInLetter(check: string[], body: string): string[] {
  const now = pieces(body);
  return [...new Set(check.flatMap((line) => {
    if (body.includes(line)) return [line];
    const mine = words(line);
    let best = "", score = 0;
    for (const s of now) {
      const theirs = words(s), same = [...mine].filter((w) => theirs.has(w)).length;
      const got = same / Math.max(mine.size, theirs.size, 1);
      if (got > score) [best, score] = [s, got];
    }
    return score >= 0.6 ? [best] : [];
  }))];
}

/** 他在页面上把空填了，这句还在信里。 */
export function stillIn(line: string, letter: string): boolean {
  if (letter.includes(line)) return true;
  if (!/\[[^\]\n]*\]/.test(line)) return false;
  let at = 0;
  return line.split(/\[[^\]\n]*\]/).every((part) => {
    const found = letter.indexOf(part, at);
    at = found + part.length;
    return found >= 0;
  });
}
