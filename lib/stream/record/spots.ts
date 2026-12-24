// 制作方法里“改过的地方”是一张清单：一样东西占一条，写它现在的样子（jimmy 2026-12-24）。
// 同一样东西换了新样子是走上另一条分支，不是往上累加：先着火、再被石头压扁，清单上只剩“压扁”。
// 每次都从原图照着清单重画，所以旧的那条一删，图上也不会有残留。
// 说的是清单上第几样，由看着图的改图 AI 指出来（produce/direct.ts），这里不猜、不背词表。纯函数。
import type { Spot } from "./format";

export const tagsOf = (words: string) =>
  words
    .replace(/[()]/g, "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

/** 一个词说的是什么东西：英文里最后一个字（“burning cabin” 是 cabin） */
export const thing = (tag: string) =>
  tag.toLowerCase().split(/\s+/).at(-1) ?? "";

/** 里面那块的中心落在外面那块里 */
const within = (inner: Spot["box"], outer: Spot["box"]) => {
  const x = (inner[0] + inner[2]) / 2;
  const y = (inner[1] + inner[3]) / 2;
  return x >= outer[0] && x <= outer[2] && y >= outer[1] && y <= outer[3];
};

/** 旧的那条换成现在的样子 */
function renewed(old: Spot, spot: Spot): Spot {
  // 只换颜色、材质：东西还在原处，照它原来的画法和框
  const recolor = spot.how === "change";
  if (old.how === "add") {
    // 它是加进来的，原图里没有，没法在原图上找，只能照新样子再加一次
    return { ...spot, how: "add", box: recolor ? old.box : spot.box };
  }
  return {
    ...spot,
    // 从原图重画，要找的是原图里的那样东西（裙子换大衣、大衣再换蓝的：找的还是裙子）
    find: old.find,
    ...(recolor ? { how: old.how, box: old.box } : {}),
  };
}

/**
 * 把这一次改动记进清单。
 * @param of 改的是清单上第几样（从 1 数）；null 是清单上没有的
 */
export function listed(
  list: Spot[],
  spot: Spot,
  of: number | null = null
): Spot[] {
  const old = of === null ? undefined : list[of - 1];
  // 只把画坏的地方修好，不算换样子，旧的那条还要靠它
  if (!old || spot.how === "fix") {
    return [...list, spot];
  }
  const at = list.indexOf(old);
  return [
    ...list.filter(
      (s, i) =>
        i !== at &&
        // 后来在它身上改过、修过的，跟着旧样子一起走；还成立的，新的那条里已经写上了
        !(i > at && s.how !== "add" && within(s.box, old.box))
    ),
    renewed(old, spot),
  ];
}
