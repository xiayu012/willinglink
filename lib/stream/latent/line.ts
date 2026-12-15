// 他刷出来的那条线：刷的每一下直接驱动生产。
//
// 老板 2026-12-15：目的不是越刷越收敛，就是驱动生产；收敛只是反证（连一点反应都没有说明生产错了）。
// 所以这里没有“锁住”“越收越小”之类的收敛机制，每一代按同样的幅度变。
//
// 只读生产记录（描述里的一段段料、种子），不看图：
// - 线头：他最近一张明确留下的作品（赞、收藏、截图、分享；没有就用停留明显长的）。
// - 换掉：他秒划掉的作品里出现、却从没在他留下的作品里出现过的料，下一代不再用。
// - 下一代：线头的描述为底，换一到三段同槽位的别的料，种子挪一步。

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
  const everKept = new Set<string>();
  for (const k of kept) {
    for (const p of splitPhrases(mainPrompt(k.genome))) {
      everKept.add(p);
    }
  }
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
    rejected,
    keptCount: kept.length,
    explicit: explicit.length > 0,
  };
}

/** 线头的下一代：换一到三段料，种子挪一步。 */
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
    .filter(({ k }) => k && slotOf(k) >= 0);
  const out = raw.slice();
  const value = (p: string) =>
    Math.max(0, valueOf(book, p)) * 3 + (prior ? worldValue(prior, p) : 0.1);
  const usableMember = (p: string) =>
    !line.rejected.has(p) && !keys.includes(p);
  const want = 1 + Math.floor(rng() * 3);
  const changes = Math.min(open.length, want);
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
    }
  }
  // 一半的时候从他留下价值的料里加一样新的进来；描述里认不出槽位时也加。
  if (changes === 0 || rng() < 0.5) {
    const valued = [...book.keys()].filter(
      (p) => slotOf(p) >= 0 && valueOf(book, p) > 0 && usableMember(p)
    );
    const add = pickWeighted(valued, (p) => valueOf(book, p), rng);
    if (add) {
      out.push(add);
    }
  }
  const moved = nudge(line.head, rng, 0.05 + rng() * 0.45, 0);
  return {
    noise: moved.noise,
    text: [{ prompt: out.join(", ").slice(0, 400), w: 1 }],
  };
}
