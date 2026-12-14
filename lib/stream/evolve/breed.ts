// 选择与繁殖：把一个人刷过的判断，变成给他的下一批作品。
//
// 规则只有两条：
// 1. 每个人只和他自己比（停留时间按他自己的中位数换算），没有全站标准，不评判谁的品味。
// 2. 每批一半从他自己留下的基因繁殖（进化组），一半是全新的随机基因（对照组）。
//    两组外观一样、用户分不出来；进化组越来越比对照组受他喜欢，才证明「刷就是生产」成立。

import type { Factory, Rng } from "./factory";

export type Arm = "evolved" | "control";

/** 一次「看过」：离开这张时记下的全部判断。 */
export type Judgment = {
  artifactId: string;
  dwellMs: number;
  /** 离开时的划动速度 px/ms（正数），没有就 0 */
  velocity?: number;
  liked?: boolean;
  saved?: boolean;
  shared?: boolean;
  /** 划走后又翻回来看 */
  revisited?: boolean;
};

export type Judged<G> = Judgment & { genome: G };

export type Child<G> = { genome: G; arm: Arm; parents: string[] };

/** 划走快于这个算「秒划」。 */
const FAST_SKIP_MS = 450;

function median(values: number[]): number {
  if (values.length === 0) {
    return 1500;
  }
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * 把一个人的判断换算成分数（只在他自己的判断之间可比）。
 * 停留：相对他自己中位数的对数，截在 [-1, 1.5]；秒划 -1；点赞 +2，收藏 +3，分享 +2，回看 +1。
 */
export function scoreJudgments(judgments: Judgment[]): Map<string, number> {
  const typical = median(judgments.map((j) => j.dwellMs));
  const scores = new Map<string, number>();
  for (const j of judgments) {
    let s = Math.max(
      -1,
      Math.min(1.5, Math.log2(Math.max(j.dwellMs, 50) / Math.max(typical, 50)))
    );
    if (j.dwellMs < FAST_SKIP_MS) {
      s -= 1;
    }
    if (j.liked) {
      s += 2;
    }
    if (j.saved) {
      s += 3;
    }
    if (j.shared) {
      s += 2;
    }
    if (j.revisited) {
      s += 1;
    }
    // 同一张看了多次，取最好的一次。
    scores.set(j.artifactId, Math.max(scores.get(j.artifactId) ?? -99, s));
  }
  return scores;
}

export type BreedOptions = {
  /** 一批几张 */
  batch: number;
  /** 进化组占比 */
  evolvedShare: number;
  /** 至少判断过几张才开始繁殖 */
  minJudged: number;
  /** 取分数前几名做父母 */
  eliteSize: number;
  /** 变异强度 0..1 */
  strength: number;
  /** 杂交概率 */
  crossRate: number;
  /**
   * 新鲜度：进化出的作品和他最近看过的每一张（以及同批其它作品）至少差这么远（factory.distance）。
   * 不够远就加大变异重来。这是「人会腻」这条事实，不是系统的口味判断。
   */
  novelty: number;
  /** 和最近多少张比新鲜度 */
  noveltyWindow: number;
};

export const DEFAULT_BREED: BreedOptions = {
  batch: 10,
  evolvedShare: 0.5,
  minJudged: 4,
  eliteSize: 6,
  strength: 0.35,
  crossRate: 0.3,
  novelty: 0.06,
  noveltyWindow: 60,
};

/** 不够新鲜时最多重来几次；每次变异强度乘 1.5。 */
const NOVELTY_TRIES = 8;

/** 给这个人生下一批。进化组和对照组随机交错，用户分不出来。 */
export function breedBatch<G>(
  factory: Factory<G>,
  judged: Judged<G>[],
  rng: Rng,
  options: BreedOptions = DEFAULT_BREED
): Child<G>[] {
  const scores = scoreJudgments(judged);
  const unique = new Map<string, Judged<G>>();
  for (const j of judged) {
    unique.set(j.artifactId, j);
  }
  const ranked = [...unique.values()]
    .map((j) => ({ j, s: scores.get(j.artifactId) ?? 0 }))
    .sort((a, b) => b.s - a.s);
  // 只拿他真的喜欢过（分数 > 0）的做父母；划走的不繁殖，这就是「不喜欢」参与生产。
  const elite = ranked
    .filter((r) => r.s > 0)
    .slice(0, options.eliteSize)
    .map((r) => r.j);
  const canEvolve = unique.size >= options.minJudged && elite.length > 0;
  const evolvedCount = canEvolve
    ? Math.round(options.batch * options.evolvedShare)
    : 0;

  const children: Child<G>[] = [];
  const seen = judged.slice(-options.noveltyWindow).map((j) => j.genome);
  const isFresh = (g: G) =>
    [...seen, ...children.map((c) => c.genome)].every(
      (other) => factory.distance(g, other) >= options.novelty
    );
  for (let i = 0; i < evolvedCount; i++) {
    // 排名越靠前越容易被选为父母。
    const pick = () => elite[Math.floor(rng() ** 1.7 * elite.length)];
    let child: Child<G> | null = null;
    let strength = options.strength;
    for (let attempt = 0; attempt < NOVELTY_TRIES; attempt++) {
      const a = pick();
      if (elite.length > 1 && rng() < options.crossRate) {
        let b = pick();
        if (b.artifactId === a.artifactId) {
          b = elite[(elite.indexOf(a) + 1) % elite.length];
        }
        child = {
          genome: factory.mutate(
            factory.cross(a.genome, b.genome, rng),
            rng,
            strength * 0.5
          ),
          arm: "evolved",
          parents: [a.artifactId, b.artifactId],
        };
      } else {
        child = {
          genome: factory.mutate(a.genome, rng, strength),
          arm: "evolved",
          parents: [a.artifactId],
        };
      }
      if (isFresh(child.genome)) {
        break;
      }
      // 太像看过的：变得更大胆一点再试。
      strength = Math.min(1, strength * 1.5);
    }
    if (child) {
      children.push(child);
    }
  }
  while (children.length < options.batch) {
    children.push({ genome: factory.random(rng), arm: "control", parents: [] });
  }
  // 洗牌：两组交错出现。
  for (let i = children.length - 1; i > 0; i--) {
    const k = Math.floor(rng() * (i + 1));
    [children[i], children[k]] = [children[k], children[i]];
  }
  return children;
}

/**
 * 进化组胜率：从对照组和进化组各随机抽一张，进化组得分更高的概率（0.5 = 没有作用）。
 * 用 Mann-Whitney 的 U 统计量算，平局算半个。
 */
export function evolvedWinRate(
  rows: { arm: Arm; score: number }[]
): number | null {
  const e = rows.filter((r) => r.arm === "evolved").map((r) => r.score);
  const c = rows.filter((r) => r.arm === "control").map((r) => r.score);
  if (e.length === 0 || c.length === 0) {
    return null;
  }
  let wins = 0;
  for (const x of e) {
    for (const y of c) {
      wins += x > y ? 1 : x === y ? 0.5 : 0;
    }
  }
  return wins / (e.length * c.length);
}
