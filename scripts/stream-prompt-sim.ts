// 机器人测试员（提示词工厂）：每个机器人在每一类词里偷偷喜欢几个词（比如喜欢「猫」「胶片感」「黄色雨衣」），
// 共用一个池子刷，看「自己的」和「池子」是不是比随机对照更受它喜欢。
// 用法：pnpm exec tsx scripts/stream-prompt-sim.ts [每个机器人刷几张，默认 400] [种子，默认 1]
// 纯本地计算，不出图、不花钱。

import { type Rng, seededRng } from "../lib/stream/recipe/factory";
import {
  DEFAULT_PRODUCE,
  type PoolItem,
  produceBatch,
} from "../lib/stream/recipe/produce";
import { type PromptGenome, promptFactory } from "../lib/stream/recipe/prompt";
import {
  type Arm,
  type Judged,
  scoreJudgments,
  winRate,
} from "../lib/stream/recipe/value";

const swipes = Number(process.argv[2] ?? 400);
const seed = Number(process.argv[3] ?? 1);
const rng = seededRng(seed);
const kinds = [
  "subject",
  "outfit",
  "scene",
  "style",
  "light",
  "camera",
] as const;

/** 秘密口味：在几类里各喜欢几个词；weights 越大越在乎这一类。 */
function makeTaste(r: Rng, careKinds: number) {
  const liked = new Map<string, Set<unknown>>();
  const shuffled = [...kinds].sort(() => r() - 0.5).slice(0, careKinds);
  for (const kind of shuffled) {
    const words = new Set<unknown>();
    for (let i = 0; i < 3; i++) {
      words.add(promptFactory.freshPart(kind, r));
    }
    liked.set(kind, words);
  }
  return (g: PromptGenome) => {
    let hit = 0;
    for (const [kind, words] of liked) {
      if (words.has(g[kind as keyof PromptGenome])) {
        hit += 1;
      }
    }
    return hit / Math.max(1, liked.size);
  };
}

const robots = [
  { name: "在乎 2 类", appeal: makeTaste(seededRng(seed * 7 + 1), 2) },
  { name: "在乎 3 类", appeal: makeTaste(seededRng(seed * 7 + 2), 3) },
  {
    name: "在乎 3 类（和上一个一样的口味）",
    appeal: makeTaste(seededRng(seed * 7 + 2), 3),
  },
  { name: "在乎 4 类", appeal: makeTaste(seededRng(seed * 7 + 3), 4) },
  { name: "没有口味（应≈0.5）", appeal: () => rng() },
];

function swipe(appeal: number, r: Rng) {
  const noisy = Math.min(1, Math.max(0, appeal + (r() - 0.5) * 0.25));
  return {
    dwellMs: Math.round(250 + noisy ** 2 * 5000 * (0.6 + r() * 0.8)),
    liked: r() < noisy ** 3 * 0.9,
    saved: r() < noisy ** 6 * 0.6,
    velocity: 0,
  };
}

type Seen = Judged<PromptGenome> & { appeal: number };
let nextId = 0;
const made = new Map<string, { genome: PromptGenome; maker: string }>();
const histories = new Map<string, Seen[]>(robots.map((r) => [r.name, []]));
while (robots.some((r) => (histories.get(r.name) ?? []).length < swipes)) {
  for (const robot of robots) {
    const history = histories.get(robot.name) ?? [];
    if (history.length >= swipes) {
      continue;
    }
    const seenIds = new Set(history.map((h) => h.artifactId));
    const pool: PoolItem<PromptGenome>[] = [];
    for (const [id, m] of made) {
      if (m.maker !== robot.name && !seenIds.has(id)) {
        pool.push({ artifactId: id, genome: m.genome, maker: m.maker });
      }
    }
    const batch = produceBatch(
      promptFactory,
      history.slice(-200),
      pool.slice(-500),
      rng,
      DEFAULT_PRODUCE
    );
    for (const item of batch) {
      const id = item.source === "pool" ? item.artifactId : `a${nextId++}`;
      if (item.source === "new" && item.arm === "mine") {
        made.set(id, { genome: item.genome, maker: robot.name });
      }
      const appeal = robot.appeal(item.genome);
      history.push({
        artifactId: id,
        genome: item.genome,
        arm: item.arm,
        appeal,
        ...swipe(appeal, rng),
      });
    }
  }
}

const avg = (xs: number[]) =>
  xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const fmt = (v: number | null) => (v == null ? " -  " : v.toFixed(2));
console.log(
  `${robots.length} 个机器人各刷 ${swipes} 张（提示词工厂），胜率 0.50 = 没用`
);
for (const robot of robots) {
  const h = (histories.get(robot.name) ?? []).slice(0, swipes);
  const windows: string[] = [];
  const step = 50;
  for (let s = 0; s < h.length; s += step) {
    const slice = h.slice(s, s + step);
    const sc = scoreJudgments(slice);
    windows.push(
      fmt(
        winRate(
          slice.map((j) => ({ arm: j.arm, score: sc.get(j.artifactId) ?? 0 })),
          "mine"
        )
      )
    );
  }
  const late = h.slice(Math.floor(h.length / 2));
  const sc = scoreJudgments(late);
  const scored = late.map((j) => ({
    arm: j.arm as Arm,
    score: sc.get(j.artifactId) ?? 0,
  }));
  const by = (arm: Arm) => late.filter((j) => j.arm === arm);
  const distinct = new Set(
    by("mine").map((j) => kinds.map((k) => j.genome[k]).join("|"))
  ).size;
  console.log(
    `${robot.name} | mine ${windows.join("→")} | pool ${fmt(winRate(scored, "pool"))} | 吸引力 mine ${avg(by("mine").map((j) => j.appeal)).toFixed(2)} pool ${avg(by("pool").map((j) => j.appeal)).toFixed(2)} 对照 ${avg(by("control").map((j) => j.appeal)).toFixed(2)} | 后半段 mine 不同配方 ${distinct}/${by("mine").length}`
  );
}
