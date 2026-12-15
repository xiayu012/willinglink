// 近邻召回：他留下的每一张图本身就是种子，不压成分、不起名字。
// 一张作品 = 它的出图过程（描述的词 + 种子噪声）；两张有多近 = 过程里共有的东西占多少。
// 候选的"像不像他"= 离他留下的哪一张最近（取最近的一张，不是把分数加起来）。
import type { LatentGenome } from "./genome";

export type Trace = { words: Map<string, number>; seeds: Map<number, number> };

/**
 * 出图过程原样拆成料：描述按逗号、句号拆成一整句一整句（不再拆成单词，
 * 拆成单词会丢掉词的搭配，“红猫蓝椅”和“蓝猫红椅”会被当成一样），
 * 每句料和每份种子都带着它在这张作品里占的分量。只读出图记录，不看画出来的图。
 */
export function traceOf(g: LatentGenome): Trace {
  const words = new Map<string, number>();
  for (const t of g.text) {
    for (const raw of t.prompt.toLowerCase().split(/[,.;|，。；]+/)) {
      const phrase = raw.replace(/\s+/g, " ").trim();
      if (phrase.length > 1) {
        words.set(phrase, (words.get(phrase) ?? 0) + t.w);
      }
    }
  }
  const seeds = new Map<number, number>();
  for (const n of g.noise) {
    seeds.set(n.seed, (seeds.get(n.seed) ?? 0) + n.w);
  }
  return { words, seeds };
}

/** 0..1：词的加权重合（越少见的词越能说明像，由调用方给 idf）+ 共享种子 */
export function closeness(
  a: Trace,
  b: Trace,
  idf: (w: string) => number
): number {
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
  // 种子按分量算重合：两张共用同一份噪声各占多少，取小的那份。
  let shared = 0;
  for (const [s, wa] of a.seeds) {
    shared += Math.min(wa, b.seeds.get(s) ?? 0);
  }
  return 0.7 * text + 0.3 * Math.min(1, shared);
}

/** 料越少见越有区分度：用候选加他留下的作品里的出现次数算 */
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
