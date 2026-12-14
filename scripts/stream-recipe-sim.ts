// 机器人测试员：一群带「秘密口味」的假用户同时刷，共用一个池子，检验三件事：
//
// 1. 提取：用他自己的料账组合出来的作品（mine），比随机对照更受他喜欢——胜率必须明显高于 0.5。
// 2. 匹配：别人的判断造出来、摆在池子里被他刷到的作品（pool），对口味相近的人也要胜过对照。
// 3. 不自欺：没有口味的机器人，两项胜率都必须停在 0.5 附近。
// 另外盯着：会腻的机器人（照老板 12-14 实测做的）点赞率不能塌；口味相反的两个不许被平均掉。
//
// 用法：pnpm exec tsx scripts/stream-recipe-sim.ts [每个机器人刷几张，默认 600] [种子，默认 1]
// 纯本地计算，不连数据库、不花钱。每次改生产或记账的代码都跑一遍。

import {
  ingredientsOf,
  type Rng,
  seededRng,
} from "../lib/stream/recipe/factory";
import {
  type ProceduralGenome,
  proceduralDistance,
  proceduralFactory,
} from "../lib/stream/recipe/procedural";
import {
  DEFAULT_PRODUCE,
  type PoolItem,
  produceBatch,
} from "../lib/stream/recipe/produce";
import {
  type Arm,
  type Judged,
  scoreJudgments,
  winRate,
} from "../lib/stream/recipe/value";

const factory = proceduralFactory;

const hueNear = (h: number, target: number, width = 40) => {
  const d = Math.min(Math.abs(h - target), 360 - Math.abs(h - target));
  return Math.exp(-((d / width) ** 2));
};

type Robot = {
  name: string;
  /** 这张图对它有多大吸引力 0..1（秘密，系统看不到） */
  appeal: (g: ProceduralGenome, rng: Rng) => number;
  /** 像真人一样会腻：最近看过很像的，吸引力打折 */
  bores?: boolean;
};

const ROBOTS: Robot[] = [
  {
    name: "暗色少量圆（会腻）",
    bores: true,
    appeal: (g) =>
      0.4 * (1 - g.bgLight) +
      0.35 * (g.shape === "circle" ? 1 : 0) +
      0.25 * (g.count <= 8 ? 1 : 0),
  },
  {
    name: "暗色少量（相近）",
    bores: true,
    appeal: (g) => 0.55 * (1 - g.bgLight) + 0.45 * (g.count <= 8 ? 1 : 0),
  },
  {
    name: "爱蓝色圆形",
    appeal: (g) =>
      0.55 * hueNear(g.hue, 220) +
      0.45 * (g.shape === "circle" || g.shape === "ring" ? 1 : 0),
  },
  {
    name: "爱暖色密集散乱",
    appeal: (g) =>
      0.4 * hueNear(g.hue, 25) +
      0.3 * Math.min(1, g.count / 40) +
      0.3 * g.scatter,
  },
  {
    name: "爱亮",
    appeal: (g) => 0.7 * g.bgLight + 0.3 * g.saturation,
  },
  {
    name: "爱暗",
    appeal: (g) => 0.7 * (1 - g.bgLight) + 0.3 * (1 - g.saturation),
  },
  {
    name: "没有口味（应≈0.5）",
    appeal: (_g, rng) => rng(),
  },
];

/** 机器人怎么刷：吸引力越高停得越久，越可能点赞、收藏；行为带噪声，像真人。 */
function swipe(appeal: number, rng: Rng) {
  const noisy = Math.min(1, Math.max(0, appeal + (rng() - 0.5) * 0.25));
  return {
    dwellMs: Math.round(250 + noisy ** 2 * 5000 * (0.6 + rng() * 0.8)),
    liked: rng() < noisy ** 4 * 0.9,
    saved: rng() < noisy ** 8 * 0.6,
    velocity: 0,
  };
}

type Seen = Judged<ProceduralGenome> & { appeal: number; maker?: string };

const swipes = Number(process.argv[2] ?? 600);
const seed = Number(process.argv[3] ?? 1);
const rng = seededRng(seed);

// 全部作品和池子（池子 = 用某人判断价值造出来的作品）。
let nextId = 0;
const made = new Map<string, { genome: ProceduralGenome; maker: string }>();
const histories = new Map<string, Seen[]>(ROBOTS.map((r) => [r.name, []]));

while (ROBOTS.some((r) => (histories.get(r.name) ?? []).length < swipes)) {
  for (const robot of ROBOTS) {
    const history = histories.get(robot.name) ?? [];
    if (history.length >= swipes) {
      continue;
    }
    const seenIds = new Set(history.map((h) => h.artifactId));
    const pool: PoolItem<ProceduralGenome>[] = [];
    for (const [id, m] of made) {
      if (m.maker !== robot.name && !seenIds.has(id)) {
        pool.push({ artifactId: id, genome: m.genome, maker: m.maker });
      }
    }
    // 和线上一样：只拿最近 200 条判断、最近 500 件池中作品。
    const batch = produceBatch(
      factory,
      history.slice(-200),
      pool.slice(-500),
      rng,
      DEFAULT_PRODUCE
    );
    for (const item of batch) {
      let id: string;
      let maker: string | undefined;
      if (item.source === "pool") {
        id = item.artifactId;
        maker = item.maker;
      } else {
        id = `a${nextId++}`;
        if (item.arm === "mine") {
          made.set(id, { genome: item.genome, maker: robot.name });
        }
      }
      let appeal = robot.appeal(item.genome, rng);
      if (robot.bores) {
        // 最近 30 张里每有一张几乎一样的（距离 < 0.05），吸引力少两成。
        const similar = history
          .slice(-30)
          .filter(
            (h) => proceduralDistance(h.genome, item.genome) < 0.05
          ).length;
        appeal *= Math.max(0.15, 1 - 0.2 * similar);
      }
      history.push({
        artifactId: id,
        genome: item.genome,
        arm: item.arm,
        appeal,
        maker,
        ...swipe(appeal, rng),
      });
    }
  }
}

const avg = (xs: number[]) =>
  xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const fmt = (v: number | null) => (v == null ? " -  " : v.toFixed(2));

console.log(
  `${ROBOTS.length} 个机器人各刷 ${swipes} 张，共用一个池子；参数 ${JSON.stringify(DEFAULT_PRODUCE)}`
);
console.log(
  "胜率（0.50 = 没用）：mine 按时间分段 | 后半段 pool | 后半段吸引力 | 点赞率 | 多样性"
);
const credit = new Map<string, number>();
for (const robot of ROBOTS) {
  const h = (histories.get(robot.name) ?? []).slice(0, swipes);
  const step = Math.max(50, Math.floor(swipes / 6));
  const windows: string[] = [];
  for (let start = 0; start < h.length; start += step) {
    const slice = h.slice(start, start + step);
    const scores = scoreJudgments(slice);
    windows.push(
      fmt(
        winRate(
          slice.map((j) => ({
            arm: j.arm,
            score: scores.get(j.artifactId) ?? 0,
          })),
          "mine"
        )
      )
    );
  }
  const late = h.slice(Math.floor(h.length / 2));
  const lateScores = scoreJudgments(late);
  const scored = late.map((j) => ({
    arm: j.arm as Arm,
    score: lateScores.get(j.artifactId) ?? 0,
  }));
  for (const j of late) {
    if (
      j.arm === "pool" &&
      j.maker &&
      (lateScores.get(j.artifactId) ?? 0) > 0
    ) {
      credit.set(j.maker, (credit.get(j.maker) ?? 0) + 1);
    }
  }
  const byArm = (arm: Arm) => late.filter((j) => j.arm === arm);
  const nonControl = late.filter((j) => j.arm !== "control");
  // 多样性：后半段非对照作品里，不同料的个数 / 作品数 / 4 类。
  const ingredients = new Set(
    nonControl.flatMap((j) => ingredientsOf(factory, j.genome))
  );
  console.log(
    `${robot.name.padEnd(12, "　")} mine ${windows.join("→")} | pool ${fmt(winRate(scored, "pool"))} (${byArm("pool").length} 张) | 吸引力 mine ${avg(byArm("mine").map((j) => j.appeal)).toFixed(2)} pool ${avg(byArm("pool").map((j) => j.appeal)).toFixed(2)} 对照 ${avg(byArm("control").map((j) => j.appeal)).toFixed(2)} | 点赞 mine ${(avg(byArm("mine").map((j) => (j.liked ? 1 : 0))) * 100).toFixed(0)}% | 多样性 ${((ingredients.size / Math.max(1, nonControl.length * 4)) * 100).toFixed(0)}%`
  );
}
const bright = (histories.get("爱亮") ?? [])
  .slice(-swipes / 4)
  .filter((j) => j.arm === "mine");
const dark = (histories.get("爱暗") ?? [])
  .slice(-swipes / 4)
  .filter((j) => j.arm === "mine");
console.log(
  `口味相反：末段 mine 背景亮度 爱亮 ${avg(bright.map((j) => j.genome.bgLight)).toFixed(2)} / 爱暗 ${avg(dark.map((j) => j.genome.bgLight)).toFixed(2)}`
);
console.log(
  `价值归属（后半段，谁的判断造出的作品被别人留下几次）：${[...credit.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} ${v}`)
    .join("，")}`
);
