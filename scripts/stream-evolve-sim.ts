// 机器人测试员：带「秘密口味」的假用户自动刷几千张，检验「刷就是生产」是否成立。
//
// 只看一个数：进化组胜率（进化组作品得分高于对照组的概率，0.5 = 没用）。
// - 有口味的机器人：胜率必须越刷越高。
// - 没有口味的机器人（纯随机）：胜率必须停在 0.5 附近，证明我们没有自欺。
// - 口味相反的两个机器人：必须各自长出完全不同的东西，不许被平均掉。
//
// 用法：pnpm exec tsx scripts/stream-evolve-sim.ts [每个机器人刷几张，默认 600] [种子，默认 1] [新鲜度门槛，默认见 DEFAULT_BREED]
// 纯本地计算，不连数据库、不花钱。每次改进化代码都跑一遍。

import {
  breedBatch,
  DEFAULT_BREED,
  evolvedWinRate,
  type BreedOptions,
  type Judged,
  scoreJudgments,
} from "../lib/stream/evolve/breed";
import { type Rng, seededRng } from "../lib/stream/evolve/factory";
import {
  type ProceduralGenome,
  proceduralFactory,
} from "../lib/stream/evolve/procedural";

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
    // 照老板 2026-12-14 实测时的口味做的：暗色 + 少量圆，而且第 30 张左右就腻了。
    name: "暗色少量圆（会腻）",
    bores: true,
    appeal: (g) =>
      0.4 * (1 - g.bgLight) +
      0.35 * (g.shape === "circle" ? 1 : 0) +
      0.25 * (g.count <= 8 ? 1 : 0),
  },
  {
    name: "爱蓝色圆形",
    appeal: (g) =>
      0.55 * hueNear(g.hue, 220) +
      0.45 * (g.shape === "circle" || g.shape === "ring" ? 1 : 0),
  },
  {
    name: "爱暖色、密集、散乱",
    appeal: (g) =>
      0.4 * hueNear(g.hue, 25) +
      0.3 * Math.min(1, g.count / 40) +
      0.3 * g.scatter,
  },
  {
    name: "爱极简暗色（小众）",
    appeal: (g) =>
      0.4 * (1 - g.bgLight) +
      0.35 * (g.count <= 3 ? 1 : 0) +
      0.25 * (1 - g.saturation),
  },
  {
    name: "爱亮（与下一个相反）",
    appeal: (g) => 0.7 * g.bgLight + 0.3 * g.saturation,
  },
  {
    name: "爱暗（与上一个相反）",
    appeal: (g) => 0.7 * (1 - g.bgLight) + 0.3 * (1 - g.saturation),
  },
  {
    name: "没有口味（对照，胜率应≈0.5）",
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

function run(robot: Robot, swipes: number, seed: number, opts: BreedOptions) {
  const rng = seededRng(seed);
  const judged: (Judged<ProceduralGenome> & { arm: string; appeal: number })[] =
    [];
  let next = 0;
  while (judged.length < swipes) {
    // 和线上一样：只拿最近 200 条判断去繁殖。
    const batch = breedBatch(proceduralFactory, judged.slice(-200), rng, opts);
    for (const child of batch) {
      let appeal = robot.appeal(child.genome, rng);
      if (robot.bores) {
        // 最近 30 张里每有一张几乎一样的（距离 < 0.05），吸引力少两成。
        const similar = judged
          .slice(-30)
          .filter(
            (j) => proceduralFactory.distance(j.genome, child.genome) < 0.05
          ).length;
        appeal *= Math.max(0.15, 1 - 0.2 * similar);
      }
      judged.push({
        artifactId: `a${next++}`,
        genome: child.genome,
        arm: child.arm,
        appeal,
        ...swipe(appeal, rng),
      });
    }
  }
  const windows: string[] = [];
  const step = Math.max(50, Math.floor(swipes / 6));
  for (let start = 0; start < swipes; start += step) {
    const slice = judged.slice(start, start + step);
    // 每个窗口内部重新算分（只和自己比），再算胜率。
    const scores = scoreJudgments(slice);
    const wr = evolvedWinRate(
      slice.map((j) => ({
        arm: j.arm as "evolved" | "control",
        score: scores.get(j.artifactId) ?? 0,
      }))
    );
    windows.push(wr == null ? "  -  " : wr.toFixed(2));
  }
  const last = judged.slice(-Math.floor(swipes / 4));
  const evolvedTail = last.filter((j) => j.arm === "evolved");
  const avg = (xs: number[]) =>
    xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  return {
    windows,
    appealEvolved: avg(evolvedTail.map((j) => j.appeal)),
    appealControl: avg(
      last.filter((j) => j.arm === "control").map((j) => j.appeal)
    ),
    likeRateEvolved: avg(evolvedTail.map((j) => (j.liked ? 1 : 0))),
    bgLightEvolved: avg(evolvedTail.map((j) => j.genome.bgLight)),
    // 多样性：末段进化作品里「形状 × 色相 30° 一格 × 数量档」不同组合的占比。
    // 太低说明塌缩成同一张图反复出现——机器人不会腻，真人会，所以要盯着。
    diversity:
      new Set(
        evolvedTail.map(
          (j) =>
            `${j.genome.shape}|${Math.floor(j.genome.hue / 30)}|${Math.floor(Math.log2(j.genome.count))}|${Math.floor(j.genome.bgLight * 4)}`
        )
      ).size / Math.max(1, evolvedTail.length),
  };
}

const swipes = Number(process.argv[2] ?? 600);
const seed = Number(process.argv[3] ?? 1);
const opts = {
  ...DEFAULT_BREED,
  // 第三个参数可以改新鲜度门槛，填 0 = 关掉，用来对比。
  novelty: Number(process.argv[4] ?? DEFAULT_BREED.novelty),
};
console.log(
  `每个机器人刷 ${swipes} 张；参数 ${JSON.stringify(opts)}\n胜率按时间分段（0.50 = 没用）：`
);
const results: Record<string, ReturnType<typeof run>> = {};
for (const [i, robot] of ROBOTS.entries()) {
  const r = run(robot, swipes, seed * 100 + i, opts);
  results[robot.name] = r;
  console.log(
    `${robot.name.padEnd(18, "　")} 胜率 ${r.windows.join(" → ")} | 末段吸引力 进化 ${r.appealEvolved.toFixed(2)} vs 对照 ${r.appealControl.toFixed(2)} | 进化组点赞率 ${(r.likeRateEvolved * 100).toFixed(0)}% | 多样性 ${(r.diversity * 100).toFixed(0)}%`
  );
}
const bright = results["爱亮（与下一个相反）"];
const dark = results["爱暗（与上一个相反）"];
console.log(
  `口味相反的两个机器人，末段进化作品的背景亮度：爱亮 ${bright.bgLightEvolved.toFixed(2)} / 爱暗 ${dark.bgLightEvolved.toFixed(2)}（差得越远越好，不许被平均掉）`
);
