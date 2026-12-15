// 他刷出来的那条线：刷的每一下直接驱动生产，越刷越收敛。
//
// 老板 2026-12-14：“应该越刷越是接近这个结果，越去确定”；“用户心态像是玩我的世界里的创造模式”；
// “把这个衣服和这个女主角的脸放在一起，变成了一个作品”。
//
// 只读生产记录（描述里的一段段料、种子），不看图：
// - 线头：他最近一张留下的作品（赞、收藏、截图、分享、回看，或停留明显比他平常长）。
// - 锁住：线头里的料，在他最近留下的别的作品里也出现过的，说明他一再留下它，下一代不动。
//   留下的越多，锁住的越多，变的越少，画面就越收敛。
// - 换掉：他秒划掉的作品里出现、却从没在他留下的作品里出现过的料，下一代不再用。
// - 下一代：线头的描述原样为底，只把没锁住的一两段换成同槽位的别的料；种子大体不变（构图留着）。

import type { Rng } from "../recipe/factory";
import { type Judged, scoreJudgments } from "../recipe/value";
import type { Corpus } from "../slots/corpus";
import { type PhraseBook, pickWeighted, valueOf } from "../slots/ledger";
import { splitPhrases } from "../slots/phrases";
import { loadPrior, worldValue } from "../slots/prior";
import { isOldVocab, type LatentGenome, nudge } from "./genome";

/** 分数到这个算「留下」。 */
const KEEP = 1;
/** 分数到这个算「很快划走」（比他平常停留短不少）。 */
const SKIP = -0.5;

export type Line = {
  headId: string;
  head: LatentGenome;
  /** 线头描述里锁住、下一代不动的料 */
  locked: Set<string>;
  /** 下一代不再用的料 */
  rejected: Set<string>;
  /** 他最近留下了几张 */
  keptCount: number;
  /** 线头是他明确表态的（赞、收藏、截图、分享） */
  explicit: boolean;
};

const mainPrompt = (g: LatentGenome) =>
  [...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "";

/** judged：按时间从旧到新。 */
export function lineOf(judged: Judged<LatentGenome>[]): Line | null {
  const usable = judged.filter((j) => !isOldVocab(j.genome));
  if (usable.length === 0) {
    return null;
  }
  const scores = scoreJudgments(usable);
  const kept = usable.filter((j) => (scores.get(j.artifactId) ?? 0) >= KEEP);
  // 线头只认他明确表态的（赞、收藏、截图、分享）；停留久一点不换线头，免得多看两秒就把方向带走。
  // 他还没明确表态过，才退而用停留久的那张。
  const explicit = kept.filter(
    (j) => j.liked || j.saved || j.captured || j.shared
  );
  const head = explicit.at(-1) ?? kept.at(-1);
  if (!head) {
    return null;
  }
  const keptPhrases = new Map<string, number>();
  for (const k of kept.slice(-8)) {
    for (const p of new Set(splitPhrases(mainPrompt(k.genome)))) {
      keptPhrases.set(p, (keptPhrases.get(p) ?? 0) + 1);
    }
  }
  const everKept = new Set<string>();
  for (const k of kept) {
    for (const p of splitPhrases(mainPrompt(k.genome))) {
      everKept.add(p);
    }
  }
  const locked = new Set(
    splitPhrases(mainPrompt(head.genome)).filter(
      (p) => (keptPhrases.get(p) ?? 0) >= 2
    )
  );
  const rejected = new Set<string>();
  for (const j of usable.slice(-60)) {
    if ((scores.get(j.artifactId) ?? 0) <= SKIP) {
      for (const p of splitPhrases(mainPrompt(j.genome))) {
        if (!everKept.has(p)) {
          rejected.add(p);
        }
      }
    }
  }
  return {
    headId: head.artifactId,
    head: head.genome,
    locked,
    rejected,
    keptCount: kept.length,
    explicit: explicit.length > 0,
  };
}

/** 线头的下一代：只换没锁住的一两段料，种子挪一小步。 */
export function nextOnLine(
  line: Line,
  c: Corpus,
  book: PhraseBook,
  rng: Rng
): LatentGenome {
  const prior = loadPrior(c.prompts.length);
  const slotOf = (p: string) => c.slots.slotOf.get(p) ?? -1;
  const raw = mainPrompt(line.head)
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const keys = raw.map((x) => splitPhrases(x)[0] ?? "");
  const open = keys
    .map((k, i) => ({ k, i }))
    .filter(({ k }) => k && !line.locked.has(k) && slotOf(k) >= 0);
  const out = raw.slice();
  const value = (p: string) =>
    Math.max(0, valueOf(book, p)) * 3 + (prior ? worldValue(prior, p) : 0.1);
  const usableMember = (p: string) =>
    !line.rejected.has(p) && !keys.includes(p);
  // 锁住的越多，变的越少：刚开始一次换三段、构图也挪得多，锁住越多换得越少、挪得越小。
  const settle = Math.min(1, line.locked.size / 6);
  const want = Math.max(1, Math.round(3 - 2 * settle + (rng() < 0.3 ? 1 : 0)));
  const changes = Math.min(open.length, want);
  let changed = false;
  for (let n = 0; n < changes; n++) {
    const pick = open.splice(Math.floor(rng() * open.length), 1)[0];
    if (!pick) {
      break;
    }
    const members = (c.slots.members[slotOf(pick.k)] ?? []).filter(
      usableMember
    );
    const swap = pickWeighted(members.slice(0, 400), value, rng);
    if (swap) {
      out[pick.i] = swap;
      changed = true;
    }
  }
  // 没什么可换的（全锁住了，或描述里认不出槽位）：从他留下价值的料里加一样新的进来。
  // 一样都没换成，也一定加一样：每一代至少有一处描述跟上一代不同（老板 12-14：兄弟图几乎一样）。
  if (!changed || rng() < 0.5 - 0.3 * settle) {
    const valued = [...book.keys()].filter(
      (p) => slotOf(p) >= 0 && valueOf(book, p) > 0 && usableMember(p)
    );
    const add = pickWeighted(valued, (p) => valueOf(book, p), rng);
    const fallback =
      add ??
      pickWeighted(
        (c.slots.members[Math.floor(rng() * c.slots.members.length)] ?? [])
          .filter(usableMember)
          .slice(0, 400),
        value,
        rng
      );
    if (fallback) {
      out.push(fallback);
    }
  }
  // 噪声每一代至少挪 15%：挪得太少（以前最小 5%）两张图几乎一模一样，等于白画一张。
  // 锁住的越多，上限越小（越收越近），但下限不变。
  const moved = nudge(line.head, rng, 0.15 + rng() * (0.35 - 0.2 * settle), 0);
  return {
    noise: moved.noise,
    text: [{ prompt: out.join(", ").slice(0, 400), w: 1 }],
  };
}
