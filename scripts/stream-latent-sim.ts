// 机器人测试员（出图过程工厂 latent-v1）：不出图、不花钱，检验「只靠算法混合 / 挪步」能不能往一个人的口味走。
//
// 模拟：每份种子噪声对应一个 64 维的随机向量（真模型里就是那片噪声），一句描述也对应一个随机向量；
// 一张图的「样子」= 噪声混合向量（按 sqrt(Σw²) 归一，和 worker 里一样）拼上描述混合向量。
// 每个机器人有一个只有它知道的口味方向，吸引力 = 样子在这个方向上的投影——系统看不到这个方向，
// 也不知道它对应什么（就像光线、氛围这些说不出名字的东西）。
// 用法：pnpm exec tsx scripts/stream-latent-sim.ts [每个机器人刷几张，默认 400] [种子，默认 1]

import { seededRng } from "../lib/stream/recipe/factory";
import { DEFAULT_PRODUCE, type PoolItem } from "../lib/stream/recipe/produce";
import { type Arm, type Judged, scoreJudgments, winRate } from "../lib/stream/recipe/value";
import type { LatentGenome } from "../lib/stream/latent/genome";
import { produceLatentBatch } from "../lib/stream/latent/produce";

const swipes = Number(process.argv[2] ?? 400);
const seed = Number(process.argv[3] ?? 1);
const rng = seededRng(seed);
const DIM = 64;

const cache = new Map<string, number[]>();
function vec(key: string): number[] {
  let v = cache.get(key);
  if (!v) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) {
      h = Math.imul(h ^ key.charCodeAt(i), 16777619);
    }
    const r = seededRng(h >>> 0);
    v = Array.from({ length: DIM }, () => {
      const u = Math.max(1e-9, r());
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
    });
    cache.set(key, v);
  }
  return v;
}

function look(g: LatentGenome) {
  const n = new Array(DIM).fill(0);
  let norm = 0;
  for (const p of g.noise) {
    const v = vec(`n${p.seed}`);
    for (let i = 0; i < DIM; i++) n[i] += p.w * v[i];
    norm += p.w * p.w;
  }
  const t = new Array(DIM).fill(0);
  const tw = g.text.reduce((s, p) => s + p.w, 0);
  for (const p of g.text) {
    const v = vec(`t${p.prompt}`);
    for (let i = 0; i < DIM; i++) t[i] += (p.w / tw) * v[i];
  }
  return { n: n.map((x) => x / Math.sqrt(norm)), t };
}

function robot(name: string, s: number, textCare: number) {
  const r = seededRng(s);
  const dir = (k: string) => vec(`${k}${Math.floor(r() * 1e9)}`);
  const dn = dir("dn");
  const dt = dir("dt");
  return {
    name,
    appeal(g: LatentGenome) {
      const { n, t } = look(g);
      const dot = (a: number[], b: number[]) =>
        a.reduce((sum, x, i) => sum + x * b[i], 0) / DIM;
      const x = (1 - textCare) * dot(n, dn) + textCare * dot(t, dt);
      return 1 / (1 + Math.exp(-8 * x));
    },
  };
}

const robots = [
  robot("只在乎噪声那头（光线构图之类）", seed * 11 + 1, 0),
  robot("一半一半", seed * 11 + 2, 0.5),
  robot("一半一半（同口味）", seed * 11 + 2, 0.5),
  robot("偏描述", seed * 11 + 3, 0.8),
  { name: "没有口味（应≈0.5）", appeal: () => rng() },
];

type Seen = Judged<LatentGenome> & { appeal: number };
const histories = new Map<string, Seen[]>(robots.map((r) => [r.name, []]));
const pool: PoolItem<LatentGenome>[] = [];
let nextId = 0;

for (let round = 0; round < swipes / DEFAULT_PRODUCE.batch; round++) {
  for (const r of robots) {
    const history = histories.get(r.name) as Seen[];
    const batch = produceLatentBatch(
      history,
      pool.filter((p) => p.maker !== r.name).slice(-500),
      rng
    );
    for (const item of batch) {
      const id = item.source === "pool" ? item.artifactId : `a${nextId++}`;
      if (item.source === "new" && item.arm === "mine") {
        pool.push({ artifactId: id, genome: item.genome, maker: r.name });
      }
      const appeal = r.appeal(item.genome);
      const noisy = Math.min(1, Math.max(0, appeal + (rng() - 0.5) * 0.25));
      history.push({
        artifactId: id,
        genome: item.genome,
        arm: item.arm,
        appeal,
        dwellMs: Math.round(250 + noisy ** 2 * 5000 * (0.6 + rng() * 0.8)),
        velocity: 0,
        liked: rng() < noisy ** 3 * 0.9,
        saved: rng() < noisy ** 6 * 0.6,
        shared: false,
        revisited: false,
      });
    }
  }
}

const fmt = (x: number | null) => (x === null ? " -- " : x.toFixed(2));
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
console.log(`${robots.length} 个机器人各刷 ${swipes} 张（出图过程工厂），胜率 0.50 = 没用`);
for (const r of robots) {
  const h = histories.get(r.name) as Seen[];
  const sc = scoreJudgments(h);
  const windows: string[] = [];
  for (let s = 0; s < h.length; s += 50) {
    const slice = h.slice(s, s + 50);
    windows.push(fmt(winRate(slice.map((j) => ({ arm: j.arm as Arm, score: sc.get(j.artifactId) ?? 0 })), "mine")));
  }
  const late = h.slice(h.length / 2);
  const by = (arm: Arm) => late.filter((j) => j.arm === arm);
  console.log(
    `${r.name} | mine ${windows.join("→")} | pool ${fmt(winRate(late.map((j) => ({ arm: j.arm as Arm, score: sc.get(j.artifactId) ?? 0 })), "pool"))} | 吸引力 mine ${avg(by("mine").map((j) => j.appeal)).toFixed(2)} pool ${avg(by("pool").map((j) => j.appeal)).toFixed(2)} 对照 ${avg(by("control").map((j) => j.appeal)).toFixed(2)}`
  );
}
