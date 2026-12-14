// 生产与摆放：拿判断价值去生产，生产出来的摆在池子里。
//
// 给一个人的每一批都由三种作品混在一起、随机交错，外观上分不出来：
// - mine：用他自己留下价值的料，组合成他还没见过的配方（比如他留下过的「脸」配上他留下过的「衣服」，
//   这两样从没在同一张里出现过）。偶尔换进一样新料，让新东西有机会进来。
// - pool：别人的判断造出来、摆在池子里的作品。挑和他留下过的料重合最多的；他刷到并留下，
//   就是一次匹配成功，价值记在造出它的人名下。
// - control：整份随机，只用来做盲测对照：mine、pool 必须比它更受他喜欢，才算价值真的被提取出来了。

import {
  type Factory,
  ingredientsOf,
  type Recipe,
  type Rng,
  randomGenome,
} from "./factory";
import { type IngredientValue, type Judged, ledger } from "./value";

export type PoolItem<G> = { artifactId: string; genome: G; maker: string };

export type Planned<G> =
  | {
      source: "new";
      genome: G;
      arm: "mine" | "control";
      /** 从哪几张作品繁出来的（家谱） */
      parents?: string[];
    }
  | {
      source: "pool";
      artifactId: string;
      genome: G;
      arm: "pool";
      maker: string;
    };

export type ProduceOptions = {
  batch: number;
  /** 每批里 mine 的份额 */
  mineShare: number;
  /** 每批里 pool 的份额（池子里没有合适的就让给 mine） */
  poolShare: number;
  /** 组合时每一类换成新料的概率 */
  explore: number;
};

export const DEFAULT_PRODUCE: ProduceOptions = {
  batch: 10,
  mineShare: 0.4,
  poolShare: 0.2,
  explore: 0.15,
};

const TRIES = 12;

/** 一份配方的身份：它用到的全部料。 */
function recipeKey<G>(factory: Factory<G>, genome: G) {
  return ingredientsOf(factory, genome).join("|");
}

export function produceBatch<G>(
  factory: Factory<G>,
  judged: Judged<G>[],
  pool: PoolItem<G>[],
  rng: Rng,
  options: ProduceOptions = DEFAULT_PRODUCE
): Planned<G>[] {
  const book = ledger(factory, judged);
  // 每一类里他留下价值的料，价值高的在前。
  const valued = new Map<string, IngredientValue[]>();
  for (const kind of factory.kinds) {
    valued.set(
      kind,
      [...book.values()]
        .filter((v) => v.kind === kind && v.value > 0)
        .sort((a, b) => b.value - a.value)
    );
  }
  const hasValue = [...valued.values()].some((list) => list.length > 0);
  const detail = new Set(factory.detailKinds ?? []);
  const seen = new Set(judged.map((j) => recipeKey(factory, j.genome)));

  const out: Planned<G>[] = [];

  // 池子：别人造的，挑和他的料账重合最多的。
  const poolWant = Math.round(options.batch * options.poolShare);
  const ranked = pool
    .map((p) => ({
      p,
      fit:
        ingredientsOf(factory, p.genome).reduce(
          (sum, id) => sum + Math.max(0, book.get(id)?.value ?? 0),
          0
        ) +
        rng() * 0.01,
    }))
    .sort((a, b) => b.fit - a.fit);
  for (const { p } of ranked.slice(0, poolWant)) {
    seen.add(recipeKey(factory, p.genome));
    out.push({
      source: "pool",
      artifactId: p.artifactId,
      genome: p.genome,
      arm: "pool",
      maker: p.maker,
    });
  }

  // 他自己的：组合他留下价值的料。
  const mineWant = hasValue
    ? Math.round(options.batch * (options.mineShare + options.poolShare)) -
      out.length
    : 0;
  for (let i = 0; i < mineWant; i++) {
    let genome: G | null = null;
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const recipe: Recipe = {};
      // 试得越多次，越大胆地换新料，保证组合出没见过的。
      const explore = Math.min(0.9, options.explore * (1 + attempt * 0.5));
      for (const kind of factory.kinds) {
        const list = valued.get(kind) ?? [];
        if (detail.has(kind)) {
          recipe[kind] = factory.freshPart(kind, rng);
          continue;
        }
        const pick = () => list[Math.floor(rng() ** 1.5 * list.length)].part;
        if (list.length > 0 && rng() >= explore) {
          recipe[kind] = pick();
        } else if (list.length > 0 && factory.varyPart && rng() < 0.5) {
          // 换料的一半机会：拿他留下的料稍微改一改（细调），另一半进全新的料。
          recipe[kind] = factory.varyPart(kind, pick(), rng);
        } else {
          recipe[kind] = factory.freshPart(kind, rng);
        }
      }
      const candidate = factory.join(recipe);
      if (!seen.has(recipeKey(factory, candidate))) {
        genome = candidate;
        break;
      }
    }
    if (genome) {
      seen.add(recipeKey(factory, genome));
      out.push({ source: "new", genome, arm: "mine" });
    }
  }

  while (out.length < options.batch) {
    out.push({
      source: "new",
      genome: randomGenome(factory, rng),
      arm: "control",
    });
  }
  // 洗牌：三种交错出现。
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(rng() * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
}
