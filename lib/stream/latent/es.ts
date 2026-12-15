// 进化策略：刷的动作直接作用在出图的两样来料上（老板 2026-12-14/15 同意）。
//
// FLUX 画一张图只由两样东西决定：一片初始噪声（几份种子噪声按权重相加），
// 一串提示词向量（几句描述的向量按权重平均）。这里只在这两串数字上算，不看图、不打分命名、不换词：
//   - 他留下的（赞、收藏、截图、分享、停留明显长）：下一张的两样来料由这几张的来料按权重重组，
//     越近、留得越明确的权重越大。
//   - 他秒划掉的：噪声里减去一点它的那份，往背离它的方向走。
//   - 每一张再掺进一份新噪声（变异），幅度固定在一个区间，不越收越小（老板：目的不是收敛）。
// 生产记录就是这几行权重和种子，同样的输入永远画出同一张图，无损。

import type { Rng } from "../recipe/factory";
import { type Judged, scoreJudgments } from "../recipe/value";
import {
  isOldVocab,
  type LatentGenome,
  type NoisePart,
  type TextPart,
} from "./genome";

const KEEP = 1;
const SKIP = -0.5;
const PARENTS = 5;
const MAX_PARTS = 8;
const MAX_SEED = 2 ** 31;

const mainOf = (g: LatentGenome) =>
  [...g.text].sort((a, b) => b.w - a.w)[0]?.prompt ?? "";

/** 噪声：合并同种子，按绝对值留最大的几份，按带符号的和归一（正的占绝大多数，和约等于正的那部分）。 */
function tidyNoise(parts: NoisePart[]): NoisePart[] {
  const m = new Map<number, number>();
  for (const p of parts) {
    m.set(p.seed, (m.get(p.seed) ?? 0) + p.w);
  }
  const kept = [...m.entries()]
    .filter(([, w]) => Math.abs(w) > 1e-3)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, MAX_PARTS);
  const total = kept.reduce((s, [, w]) => s + w, 0);
  const k = total > 0.1 ? total : 1;
  return kept.map(([seed, w]) => ({
    seed,
    w: Math.round((w / k) * 1e4) / 1e4,
  }));
}

function tidyText(parts: TextPart[]): TextPart[] {
  const m = new Map<string, number>();
  for (const p of parts) {
    m.set(p.prompt, (m.get(p.prompt) ?? 0) + p.w);
  }
  const kept = [...m.entries()]
    .filter(([, w]) => w > 1e-3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_PARTS);
  const total = kept.reduce((s, [, w]) => s + w, 0) || 1;
  return kept.map(([prompt, w]) => ({
    prompt,
    w: Math.round((w / total) * 1e4) / 1e4,
  }));
}

/** 把一份来料按比例 k 放进来（先按它自己的权重和归一）。 */
function share<T extends { w: number }>(parts: T[], k: number): T[] {
  const total = parts.reduce((s, p) => s + p.w, 0) || 1;
  return parts.map((p) => ({ ...p, w: (p.w / total) * k }));
}

/** judged 按时间从旧到新。他还没留下过任何一张就返回 null。 */
export function esChild(
  judged: Judged<LatentGenome>[],
  rng: Rng
): { genome: LatentGenome; parents: string[] } | null {
  const usable = judged.filter((j) => !isOldVocab(j.genome));
  const scores = scoreJudgments(usable);
  const kept = usable
    .filter((j) => (scores.get(j.artifactId) ?? 0) >= KEEP)
    .slice(-PARENTS);
  if (kept.length === 0) {
    return null;
  }
  // 越近、留得越明确，权重越大。
  const weights = kept.map((j, i) => {
    const age = kept.length - 1 - i;
    return (scores.get(j.artifactId) ?? 1) * 0.5 ** age;
  });
  const sum = weights.reduce((s, w) => s + w, 0);
  const noise: NoisePart[] = [];
  const text: TextPart[] = [];
  kept.forEach((j, i) => {
    const w = weights[i] / sum;
    noise.push(...share(j.genome.noise, w));
    text.push({ prompt: mainOf(j.genome), w });
  });
  // 变异：一份新噪声，幅度固定区间。
  noise.push({ seed: Math.floor(rng() * MAX_SEED), w: 0.2 + rng() * 0.3 });
  // 背离：最近秒划掉的几张，噪声里各减一点。
  const skipped = usable
    .slice(-20)
    .filter((j) => (scores.get(j.artifactId) ?? 0) <= SKIP)
    .slice(-3);
  for (const s of skipped) {
    noise.push(...share(s.genome.noise, -0.15 / skipped.length));
  }
  return {
    genome: { noise: tidyNoise(noise), text: tidyText(text) },
    parents: kept.map((j) => j.artifactId),
  };
}
