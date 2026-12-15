// 推荐：从公共池（已经画好的作品）里给他挑下一批。不排出图单、不调 GPU（见 README.md）。
import {
  isLatentGenome,
  isOldVocab,
  LATENT_FACTORY,
  type LatentGenome,
} from "../latent/genome";
import {
  closeness,
  makeIdf,
  nearestLiked,
  type Trace,
  traceOf,
} from "../latent/similar";
import {
  keptByOthers,
  markServed,
  poolFor,
  recentJudged,
  recentServedGenomes,
  replayFor,
  shelfFor,
} from "../recipe/store";
import { scoreJudgments } from "../recipe/value";
import { ownShare } from "../slots/compose";
import { splitPhrases } from "../slots/phrases";

type Arm = "mine" | "pool" | "control";
type Cand = { id: string; genome: LatentGenome; arm: Arm; f: number; t: Trace };

/** 一批里随机探索的比例。 */
const EXPLORE = 0.1;
/** 两张的生产过程像到这个程度，算“几乎一样”，一批里只留一张（打散）。 */
const NEAR_DUP = 0.6;
/** 打散看最近发过的这么多张：同一个主体（描述的第一样料）最近出现过就先让位。 */
const SCATTER_RECENT = 30;

/** 描述里的第一样料（主体），打散用：同一条线、同一个人的变体主体都一样。 */
function subjectOf(g: LatentGenome): string {
  const main = [...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "";
  return (splitPhrases(main)[0] ?? "").toLowerCase();
}

export type Card = {
  id: string;
  factory: string;
  genome: LatentGenome;
  src: string;
};

export async function recommend(
  visitor: string,
  want: number
): Promise<Card[]> {
  if (want <= 0) {
    return [];
  }
  const [judgedAll, shelf, pool] = await Promise.all([
    recentJudged<LatentGenome>(visitor, 2000),
    shelfFor<LatentGenome>(visitor, LATENT_FACTORY, 160),
    poolFor<LatentGenome>(visitor, LATENT_FACTORY, 200, true),
  ]);
  const judged = judgedAll.filter((j) => isLatentGenome(j.genome));
  const seen = new Set(judged.map((j) => j.artifactId));

  // 召回：池子里所有他没判断过的现成作品（他自己的变体、别人留下的、库存、别人的变体）。
  const cands: Cand[] = [];
  const ids = new Set<string>();
  const add = (id: string, genome: unknown, arm: Arm) => {
    if (ids.has(id) || seen.has(id) || !isLatentGenome(genome)) {
      return;
    }
    ids.add(id);
    cands.push({ id, genome, arm, f: 0, t: traceOf(genome) });
  };
  for (const s of shelf) {
    add(s.artifactId, s.genome, s.arm as Arm);
  }
  for (const p of pool) {
    add(p.artifactId, p.genome, "pool");
  }

  // 排序：离他留下的哪张最近（轻轻偏向他的口味），和全站真人留下得多少，按他判断过多少张混合。
  const scores = scoreJudgments(judged);
  const likedTraces = judged
    .filter((j) => (scores.get(j.artifactId) ?? 0) > 0)
    .slice(0, 300)
    .map((j) => traceOf(j.genome));
  const idf = makeIdf([...likedTraces, ...cands.map((c) => c.t)]);
  const own = ownShare(judged.filter((j) => !isOldVocab(j.genome)).length);
  const kept = await keptByOthers(
    visitor,
    cands.map((c) => c.id)
  );
  for (const c of cands) {
    const k = kept.get(c.id);
    const world = ((k?.kept ?? 0) + 1) / ((k?.seen ?? 0) + 4);
    const taste =
      likedTraces.length > 0 ? nearestLiked(c.t, likedTraces, idf) : 0;
    c.f = own * taste + (1 - own) * world + Math.random() * 1e-3;
  }
  cands.sort((a, b) => b.f - a.f);

  // 重排（打散）：同一个主体一批里只放一张、最近发过的主体先让位，过程几乎一样的也只留一张；
  // 留一成随机探索（也打散）。打散后还不够，再放宽打散用剩下的补（不断档优先）。
  const recentSubjects = new Set(
    (await recentServedGenomes<LatentGenome>(visitor, SCATTER_RECENT))
      .filter((g) => isLatentGenome(g))
      .map(subjectOf)
  );
  const chosen: Cand[] = [];
  const usedSubjects = new Set<string>();
  const exploreN = Math.round(want * EXPLORE);
  const left = cands.slice();
  const scattered = (c: Cand) => {
    const sub = subjectOf(c.genome);
    return (
      !usedSubjects.has(sub) &&
      !recentSubjects.has(sub) &&
      !chosen.some((x) => closeness(c.t, x.t, idf) > NEAR_DUP)
    );
  };
  const take = (i: number) => {
    const [c] = left.splice(i, 1);
    usedSubjects.add(subjectOf(c.genome));
    chosen.push(c);
  };
  for (let i = 0; i < left.length && chosen.length < want - exploreN; ) {
    if (scattered(left[i])) {
      take(i);
    } else {
      i++;
    }
  }
  for (
    let tries = 0;
    chosen.length < want && left.length > 0 && tries < 200;
    tries++
  ) {
    const i = Math.floor(Math.random() * left.length);
    if (scattered(left[i])) {
      take(i);
    }
  }
  while (chosen.length < want && left.length > 0) {
    take(0);
  }
  // 不断档：池子里新的不够，从他以前看过、没秒划掉、两小时内没见过的图里补。
  if (chosen.length < want) {
    for (const r of await replayFor<LatentGenome>(
      visitor,
      LATENT_FACTORY,
      want - chosen.length
    )) {
      if (
        isLatentGenome(r.genome) &&
        !chosen.some((x) => x.id === r.artifactId)
      ) {
        chosen.push({
          id: r.artifactId,
          genome: r.genome,
          arm: "control",
          f: 0,
          t: traceOf(r.genome),
        });
      }
    }
  }
  await markServed(
    visitor,
    chosen.map((c) => ({ artifactId: c.id, arm: c.arm }))
  );
  return chosen.map((c) => ({
    id: c.id,
    factory: LATENT_FACTORY,
    genome: c.genome,
    src: `/api/stream/img/${c.id}`,
  }));
}
