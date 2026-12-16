// 两份生产记录有多像。只看“种类 + 身份”和它在哪个阶段，不看图，也不认识任何具体的种类：
// 以后来了动作文件、深度视频，照样能比。给推荐当一个输入，怎么用由推荐自己决定。
//
// 头跟头比、手跟手比：同一个阶段里的同一种料才放在一起比，最后合成整份记录有多像，不把零件拆散。
// 哪种料说明问题也由记录自己说：一种料如果张张不同（种子）或张张一样，就看不出谁像谁，自然不起作用。
// 这里没有给任何一种料写死的分数。
import type { ProductionRecord } from "./format";

/** 阶段和种类 → 身份 → 分量 */
export type Traits = Map<string, Map<string, number>>;

export function traitsOf(record: ProductionRecord): Traits {
  const out: Traits = new Map();
  for (const stage of record.stages) {
    for (const { kind, id, weight } of stage.ingredients) {
      const place = `${stage.name}/${kind}`;
      const ids = out.get(place) ?? new Map<string, number>();
      ids.set(id, (ids.get(id) ?? 0) + (weight ?? 1));
      out.set(place, ids);
    }
  }
  return out;
}

/** 拿眼前这一堆记录当参照，返回一个比较两份记录的函数，0（完全不像）到 1（一样）。 */
export function makeLikeness(
  all: Traits[]
): (a: Traits | undefined, b: Traits | undefined) => number {
  const seen = new Map<string, number>();
  for (const t of all) {
    for (const ids of t.values()) {
      for (const id of ids.keys()) {
        seen.set(id, (seen.get(id) ?? 0) + 1);
      }
    }
  }
  const total = Math.max(2, all.length);
  // 越少见的越能说明像；每份都有的是 0。
  const rarity = (id: string) =>
    Math.max(0, Math.log(total / (seen.get(id) ?? 1)));
  // 一种料能说明多少：它的内容平均有多常在别的记录里再出现，又有多少见。
  const tells = new Map<string, { sum: number; n: number }>();
  for (const t of all) {
    for (const [place, ids] of t) {
      const entry = tells.get(place) ?? { sum: 0, n: 0 };
      for (const id of ids.keys()) {
        entry.sum += (seen.get(id) ?? 0) > 1 ? rarity(id) : 0;
        entry.n += 1;
      }
      tells.set(place, entry);
    }
  }
  return (a, b) => {
    if (!a || !b) {
      return 0;
    }
    let like = 0;
    let most = 0;
    for (const place of new Set([...a.keys(), ...b.keys()])) {
      const { sum, n } = tells.get(place) ?? { sum: 0, n: 0 };
      if (sum <= 0) {
        continue;
      }
      const x = a.get(place);
      const y = b.get(place);
      let inter = 0;
      let union = 0;
      for (const id of new Set([...(x?.keys() ?? []), ...(y?.keys() ?? [])])) {
        const p = Math.abs(x?.get(id) ?? 0);
        const q = Math.abs(y?.get(id) ?? 0);
        inter += Math.min(p, q) * rarity(id);
        union += Math.max(p, q) * rarity(id);
      }
      most += sum / n;
      like += union > 0 ? (sum / n) * (inter / union) : 0;
    }
    return most > 0 ? like / most : 0;
  };
}
