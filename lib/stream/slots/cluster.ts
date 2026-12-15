// 槽位自己长出来：看哪些料总是一起出现在真实提示词里，聚成堆，一堆就是一个槽位。
// 没有名字，没有人写。方法：共现网络 + 标签传播（每个料先自成一堆，反复"跟着最紧密的邻居走"，直到稳定）。

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { splitPhrases } from "./phrases";

export type Slots = {
  /** 料 → 槽位编号；-1 = 到处都出现的通用修饰（"highly detailed" 这类），不算槽位 */
  slotOf: Map<string, number>;
  /** 槽位编号 → 料（按出现次数从多到少） */
  members: string[][];
  /** 料出现的提示词数 */
  freq: Map<string, number>;
};

type Options = {
  minFreq?: number;
  maxPhrases?: number;
  /** 出现在超过这个比例的提示词里的，当通用修饰 */
  commonShare?: number;
  rounds?: number;
  minSlotSize?: number;
};

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildSlots(prompts: string[], options: Options = {}): Slots {
  const { minFreq = 8, maxPhrases = 12000, commonShare = 0.04, rounds = 12, minSlotSize = 6 } = options;
  const docs = prompts.map(splitPhrases);
  const freq = new Map<string, number>();
  for (const d of docs) {
    for (const p of d) {
      freq.set(p, (freq.get(p) ?? 0) + 1);
    }
  }
  const limit = prompts.length * commonShare;
  const kept = [...freq.entries()]
    .filter(([, n]) => n >= minFreq && n <= limit)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxPhrases)
    .map(([p]) => p);
  const id = new Map(kept.map((p, i) => [p, i]));
  // 共现次数（每个提示词里最多取 14 个料，免得长提示词把计算量炸开）
  const co = new Map<number, Map<number, number>>();
  const add = (a: number, b: number) => {
    let m = co.get(a);
    if (!m) {
      m = new Map();
      co.set(a, m);
    }
    m.set(b, (m.get(b) ?? 0) + 1);
  };
  for (const d of docs) {
    const ids = d.map((p) => id.get(p)).filter((x): x is number => x !== undefined).slice(0, 14);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        add(ids[i], ids[j]);
        add(ids[j], ids[i]);
      }
    }
  }
  const f = kept.map((p) => freq.get(p) as number);
  // 邻居的权重 = 共现次数 / sqrt(两边各自出现次数)：常客不会把大家都拉过去
  const nbrs = kept.map((_, i) => {
    const m = co.get(i);
    return m
      ? [...m.entries()].map(([j, c]) => [j, c / Math.sqrt(f[i] * f[j])] as const)
      : [];
  });
  const rng = lcg(12345);
  let label = kept.map((_, i) => i);
  const order = kept.map((_, i) => i);
  for (let r = 0; r < rounds; r++) {
    for (let i = order.length - 1; i > 0; i--) {
      const k = Math.floor(rng() * (i + 1));
      [order[i], order[k]] = [order[k], order[i]];
    }
    let changed = 0;
    for (const i of order) {
      const score = new Map<number, number>();
      for (const [j, w] of nbrs[i]) {
        score.set(label[j], (score.get(label[j]) ?? 0) + w);
      }
      let best = label[i];
      let bestScore = -1;
      for (const [l, s] of score) {
        if (s > bestScore || (s === bestScore && l < best)) {
          best = l;
          bestScore = s;
        }
      }
      if (best !== label[i]) {
        label[i] = best;
        changed++;
      }
    }
    if (changed === 0) {
      break;
    }
  }
  // 小堆不算槽位，并回"没有槽位"（-1）；剩下的重新编号。
  const groups = new Map<number, number[]>();
  label.forEach((l, i) => {
    const g = groups.get(l);
    if (g) {
      g.push(i);
    } else {
      groups.set(l, [i]);
    }
  });
  const slotOf = new Map<string, number>();
  const members: string[][] = [];
  for (const g of [...groups.values()].sort((a, b) => b.length - a.length)) {
    if (g.length < minSlotSize) {
      continue;
    }
    const n = members.length;
    members.push(g.map((i) => kept[i]).sort((a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0)));
    for (const i of g) {
      slotOf.set(kept[i], n);
    }
  }
  return { slotOf, members, freq };
}

/**
 * 预先算好的槽位（scripts/stream-slots.ts：同一位置可互相替换 + 文本编码器里推动的方向）。
 * 没有这个文件就返回 null，调用方退回上面的共现聚堆。
 */
export function loadSlotsFile(prompts: string[]): Slots | null {
  try {
    const raw = JSON.parse(
      gunzipSync(readFileSync(join(process.cwd(), "data/stream/slots.json.gz"))).toString("utf8")
    ) as { members: string[][] };
    const slotOf = new Map<string, number>();
    raw.members.forEach((g, n) => {
      for (const p of g) {
        slotOf.set(p, n);
      }
    });
    const freq = new Map<string, number>();
    for (const pr of prompts) {
      for (const p of splitPhrases(pr)) {
        if (slotOf.has(p)) {
          freq.set(p, (freq.get(p) ?? 0) + 1);
        }
      }
    }
    return { slotOf, members: raw.members, freq };
  } catch {
    return null;
  }
}
