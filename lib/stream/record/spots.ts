// 一张图上改过的那几小块，怎么收拾干净：制作方法里只留现在还算数的。
// 同一样东西换了新样子是走上另一条分支，不是往上累加（jimmy 2026-12-24）：
// 先着火、再被石头压扁，“着火”那句就该删掉。每次都从原图重画，所以删掉它，图上也不会有残留。
// 不冲突的照旧累加：屋顶涂蓝了再压扁，蓝屋顶还在。纯函数，存的时候和画的时候都过一遍。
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

/** “red coat worn by the person” 说的是 coat */
const AFTER = /\s(?:worn|on|in|with|of|at|by|for|under|over|near|behind)\s.*$/i;
/** 人和房子有好几种说法，各当成一样东西 */
const SAME: [RegExp, string][] = [
  [/^((girl|boy|person|man|woman|other)s?|people|figure)$/, "person"],
  [/^(house|cabin|hut|cottage|shed|building|home)$/, "house"],
];
const kind = (tag: string) => {
  // 1cat 就是 cat
  const word = thing(tag.replace(AFTER, "")).replace(/^\d+/, "");
  return SAME.find(([like]) => like.test(word))?.[1] ?? word;
};
const names = (s: Spot) => [kind(s.find), kind(tagsOf(s.draw)[0] ?? "")];

/** 里面那块的中心落在外面那块里 */
const within = (inner: Spot["box"], outer: Spot["box"]) => {
  const x = (inner[0] + inner[2]) / 2;
  const y = (inner[1] + inner[3]) / 2;
  return x >= outer[0] && x <= outer[2] && y >= outer[1] && y <= outer[3];
};

/** 叠在一起的部分，占小的那块多少 */
const overlap = (a: Spot["box"], b: Spot["box"]) => {
  const wide = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
  const tall = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  const size = (x: Spot["box"]) => (x[2] - x[0]) * (x[3] - x[1]);
  return wide > 0 && tall > 0 ? (wide * tall) / Math.min(size(a), size(b)) : 0;
};

/** 新的一下让旧的哪几下不作数了。只看同一样东西、同一个位置的 */
function outdated(spot: Spot, old: Spot): boolean {
  const theirs = names(old);
  const same =
    spot.how === "change" || spot.how === "replace"
      ? theirs.includes(kind(spot.find))
      : names(spot).some((n) => theirs.includes(n));
  if (!same) {
    return false;
  }
  // 挪动它：新的框要压着原来那只才算，不然就是在别处再加一只
  if (spot.how === "add") {
    return (
      (old.how === "add" || old.how === "area") &&
      overlap(old.box, spot.box) >= 0.2
    );
  }
  if (!(within(old.box, spot.box) || within(spot.box, old.box))) {
    return false;
  }
  switch (spot.how) {
    // 着火之后压扁：换了一种状态。以前把它换成城堡、涂过颜色，还算数
    case "area":
      return old.how === "area";
    // 换成别的东西：它以前什么样都不算了
    case "replace":
      return old.how !== "fix";
    // 红的再涂蓝
    case "change":
      return old.how === "change" || old.how === "replace";
    default:
      return false;
  }
}

/** 从头到尾过一遍，只留还算数的 */
export function settle(spots: Spot[]): Spot[] {
  let done: Spot[] = [];
  for (const spot of spots) {
    const gone = done.filter((old) => outdated(spot, old));
    if (gone.length === 0) {
      done.push(spot);
      continue;
    }
    const first = gone[0];
    const later = done.slice(done.indexOf(first) + 1);
    // 只为修旧样子画坏的地方，跟着旧样子一起走
    const fixes = later.filter(
      (s) => s.how === "fix" && within(s.box, first.box)
    );
    let next = spot;
    let worn: Spot[] = [];
    if (spot.how === "add") {
      // 后来在它身上改过的（红大衣）并进新的词里，跟着它走
      worn = later.filter(
        (s) =>
          !gone.includes(s) &&
          (s.how === "change" || s.how === "replace") &&
          within(s.box, first.box)
      );
      const [subject, ...rest] = tagsOf(spot.draw);
      next = {
        ...spot,
        draw: [subject, ...worn.map((s) => s.draw), ...rest].join(", "),
      };
    } else if (first.how === "add") {
      // 它本来就是加进来的，原图里没有：直接加成新的样子
      next = { ...spot, how: "add", box: first.box };
    } else if (spot.how !== "area" && first.how !== "area") {
      // 从原图重画，要找的是原图里的那样东西（裙子换大衣、大衣再换蓝的：找的还是裙子）
      next = {
        ...spot,
        find: first.find,
        how: gone.some((s) => s.how === "replace") ? "replace" : spot.how,
      };
    }
    done = done.filter(
      (s) => !(gone.includes(s) || fixes.includes(s) || worn.includes(s))
    );
    done.push(next);
  }
  return done;
}
