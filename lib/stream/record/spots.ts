// 制作方法里“改过的地方”是一张清单：一样东西占一条，写它现在的样子（jimmy 2026-12-24）。
// 同一样东西换了新样子是走上另一条分支，不是往上累加：先着火、再被石头压扁，清单上只剩“压扁”。
// 每次都从原图照着清单重画，所以旧的那条一删，图上也不会有残留。
// 说的是清单上第几样，由看着图的改图 AI 指出来（produce/direct.ts），这里不猜、不背词表。纯函数。
import type { Light, Spot } from "./format";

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
  const { find, draw, box, how } = spot;
  if (old.how === "add") {
    // 说的是它身上的一部分（裙子），还是它整个（猫换成狗）
    const itself = [old.find, tagsOf(old.draw)[0] ?? ""]
      .map(thing)
      .includes(thing(find));
    if (how === "change" || (how === "replace" && !itself)) {
      // 整个重加一次，人会变成另一个人（2026-12-24 试画：换件大衣，脸和姿势都变了，还长出翅膀）
      return { ...old, look: { find, draw, box, how } };
    }
    // 它是加进来的，原图里没有，没法在原图上找，只能照新样子再加一次
    return { ...spot, how: "add" };
  }
  // 每次都在原图上找它，所以名字和位置都用原来的（裙子换大衣、大衣再换蓝的：找的还是裙子）
  if (how === "change" || how === "replace") {
    return {
      ...spot,
      find: old.find,
      box: old.box,
      how: how === "change" ? old.how : how,
    };
  }
  // 原图里本来就有的东西换形状：新的框要盖住它原来的整个样子，不然剩半截
  // （帆船沉了，框比船小，船身还留在水上，2026-12-24 试画）
  return { ...spot, find: old.find, box: union(old.box, spot.box) };
}

const union = (a: Spot["box"], b: Spot["box"]): Spot["box"] => [
  Math.min(a[0], b[0]),
  Math.min(a[1], b[1]),
  Math.max(a[2], b[2]),
  Math.max(a[3], b[3]),
];

/**
 * 整张换时间：不改提示词重画（树和构图全变了，2026-12-24 试画），照原图轮廓一大块一大块刷。
 * 这几块排在清单最前面，之后加的东西画在它们上面。
 */
export const relit = ({ words, parts, ask }: Light): Spot[] =>
  (ask ? [parts.join(" and ")] : parts).map((part) => ({
    ...(ask ? { ask } : {}),
    find: part,
    draw: `${part}, ${words}`,
    box: [0, 0, 1, 1],
    how: "change",
    light: true,
  }));

/** 现在画面里还有的样子：不是过去的，也不是整张换光 */
export const current = (spot: Spot) => !(spot.past || spot.light);

/** 以前的几步原样排在新清单最前面（只是标成“过去的样子”不算动过） */
export const untouched = (before: Spot[], after: Spot[]) => {
  const bare = (s: Spot | undefined) => JSON.stringify({ ...s, past: undefined });
  return before.every((s, i) => bare(s) === bare(after[i]));
};

/** 照清单一下一下画：加进来又换过衣服的，先加、再换 */
export const steps = (list: Spot[]): Spot[] =>
  list.flatMap(({ look, ...spot }) => (look ? [spot, look] : [spot]));

/** 它现在的样子 */
export const present = (spot: Spot) => spot.look?.draw ?? spot.draw;

/**
 * 把这一次改动记进清单。
 * @param of 改的是清单上第几样（从 1 数）；null 是清单上没有的
 */
export function listed(
  list: Spot[],
  spot: Spot,
  of: number | null = null
): Spot[] {
  // 编号数的是现在还有的东西，过去的样子不算
  const old = list.filter(current)[of === null ? -1 : of - 1];
  // 千问听的是“把眼前这张怎么改”，所以改过的每一步按先后原样重放，新的接在最后（jimmy 2026-12-26 换千问）
  if (spot.ask) {
    return [
      ...list.map((s) =>
        s === old && spot.how !== "fix" ? { ...s, past: true as const } : s
      ),
      spot,
    ];
  }
  // 只把画坏的地方修好，不算换样子，旧的那条还要靠它
  if (!old || spot.how === "fix") {
    return [...list, spot];
  }
  const at = list.indexOf(old);
  const next = renewed(old, spot);
  // 只换了衣服、颜色：东西没动，还在清单上原来的位置
  if (next.look) {
    return list.with(at, next);
  }
  return [
    ...list.filter(
      (s, i) =>
        i !== at &&
        // 后来在它身上改过、修过的，跟着旧样子一起走；还成立的，新的那条里已经写上了
        !(i > at && s.how !== "add" && within(s.box, old.box))
    ),
    next,
  ];
}
