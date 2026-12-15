// 判断价值的结构化提取：一个人每看一张，就在这张用到的每样料上记一笔。
//
// 只有两件事：
// 1. 一次判断值多少：只和这个人自己比（停留按他自己的中位数换算），没有全站标准。
// 2. 一样料对这个人值多少：他看过的、含这样料的作品，判断的平均。
//    判断是积累下来的资产，不按时间打折（2026-12-14 老板：我们不是抖音，没有「腻」这个概念，
//    用户像在玩我的世界的创造模式）。
// 系统不给谁的判断加权，不比较人和人；这本账只是把他自己的判断摆在那里。

import {
  type Factory,
  ingredientsOf,
  type Recipe,
  valuedKinds,
} from "./factory";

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
  /** 截图或想存图（桌面截图快捷键、长按 / 右键图片） */
  captured?: boolean;
};

/** mine = 用他自己的判断价值生产的；pool = 用别人的判断价值生产、摆在池子里被他刷到的；control = 随机 */
export type Arm = "mine" | "pool" | "control";

export type Judged<G> = Judgment & {
  genome: G;
  arm: Arm;
  /** 是从他自己赞过的图往下造的 */
  own?: boolean;
};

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
 * 停留：相对他自己中位数的对数，截在 [-1, 1.5]；秒划 -1；点赞 +2，收藏 +3，截图 +3，分享 +2，回看 +1。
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
    if (j.captured) {
      s += 3;
    }
    // 同一张看了多次，取最好的一次。
    scores.set(j.artifactId, Math.max(scores.get(j.artifactId) ?? -99, s));
  }
  return scores;
}

export type IngredientValue = {
  id: string;
  kind: string;
  /** 料本身（工厂原样的那一段输入），拿去重新组合 */
  part: unknown;
  /** 对这个人的价值：> 0 = 他留下的，< 0 = 他划走的 */
  value: number;
  /** 他看过几次含这样料的作品 */
  seen: number;
};

/** 只看过一两次的料，价值往 0 收一收，免得一次手滑就定终身。 */
const PRIOR = 1;

/** 一个人的料账：每样料对他值多少。judged 按时间从旧到新。 */
export function ledger<G>(
  factory: Factory<G>,
  judged: Judged<G>[]
): Map<string, IngredientValue> {
  const scores = scoreJudgments(judged);
  const sums = new Map<
    string,
    { kind: string; part: unknown; ws: number; w: number; seen: number }
  >();
  const done = new Set<string>();
  for (let i = judged.length - 1; i >= 0; i--) {
    const j = judged[i];
    if (done.has(j.artifactId)) {
      continue;
    }
    done.add(j.artifactId);
    const weight = 1;
    const score = scores.get(j.artifactId) ?? 0;
    const recipe: Recipe = factory.split(j.genome);
    const ids = ingredientsOf(factory, j.genome);
    valuedKinds(factory).forEach((kind, k) => {
      const entry = sums.get(ids[k]) ?? {
        kind,
        part: recipe[kind],
        ws: 0,
        w: 0,
        seen: 0,
      };
      entry.ws += weight * score;
      entry.w += weight;
      entry.seen += 1;
      sums.set(ids[k], entry);
    });
  }
  const book = new Map<string, IngredientValue>();
  for (const [id, e] of sums) {
    book.set(id, {
      id,
      kind: e.kind,
      part: e.part,
      value: e.ws / (e.w + PRIOR),
      seen: e.seen,
    });
  }
  return book;
}

/**
 * 某一组的胜率：从对照组和这一组各随机抽一张，这一组得分更高的概率（0.5 = 没有作用）。
 * 用 Mann-Whitney 的 U 统计量算，平局算半个。
 */
export function winRate(
  rows: { arm: Arm; score: number }[],
  arm: Exclude<Arm, "control">
): number | null {
  const e = rows.filter((r) => r.arm === arm).map((r) => r.score);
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
