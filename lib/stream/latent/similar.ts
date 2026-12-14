// 近邻召回：他留下的每一张图本身就是种子，不压成分、不起名字。
// 一张作品 = 它的出图过程（描述的词 + 种子噪声）；两张有多近 = 过程里共有的东西占多少。
// 候选的"像不像他"= 离他留下的哪一张最近（取最近的一张，不是把分数加起来）。
import type { LatentGenome } from "./genome";

export type Trace = { words: Map<string, number>; seeds: Set<number> };

export function traceOf(g: LatentGenome): Trace {
  const words = new Map<string, number>();
  for (const t of g.text) {
    for (const w of t.prompt.toLowerCase().split(/[^a-z0-9一-鿿]+/)) {
      if (w.length > 2) {
        words.set(w, (words.get(w) ?? 0) + t.w);
      }
    }
  }
  return { words, seeds: new Set(g.noise.map((n) => n.seed)) };
}

/** 0..1：词的加权重合（越少见的词越能说明像，由调用方给 idf）+ 共享种子 */
export function closeness(a: Trace, b: Trace, idf: (w: string) => number): number {
  let inter = 0;
  let uni = 0;
  for (const [w, x] of a.words) {
    const y = b.words.get(w) ?? 0;
    const k = idf(w);
    inter += Math.min(x, y) * k;
    uni += Math.max(x, y) * k;
  }
  for (const [w, y] of b.words) {
    if (!a.words.has(w)) {
      uni += y * idf(w);
    }
  }
  const text = uni > 0 ? inter / uni : 0;
  let shared = 0;
  for (const s of a.seeds) {
    if (b.seeds.has(s)) shared++;
  }
  return 0.85 * text + 0.15 * (shared > 0 ? 1 : 0);
}

/** 词越少见越有区分度：用候选加他留下的作品里的出现次数算 */
export function makeIdf(traces: Trace[]): (w: string) => number {
  const df = new Map<string, number>();
  for (const t of traces) {
    for (const w of t.words.keys()) df.set(w, (df.get(w) ?? 0) + 1);
  }
  const n = Math.max(1, traces.length);
  return (w) => Math.log(1 + n / (1 + (df.get(w) ?? 0)));
}

/** 候选离他留下的哪张最近 */
export function nearestLiked(
  candidate: Trace,
  liked: Trace[],
  idf: (w: string) => number
): number {
  let best = 0;
  for (const l of liked) {
    const c = closeness(candidate, l, idf);
    if (c > best) best = c;
  }
  return best;
}
