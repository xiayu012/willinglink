// 推荐：从公共池（已经画好的作品）里给他挑下一批。不排出图单、不调 GPU（见 README.md）。
//
// 照抖音公开的推荐机制分四段（2026-12-15 老板：“深入理解抖音的推荐机制，很大程度上模仿”）：
//   1. 召回：多路从池子里捞候选：口味近邻、全站表现好的、刚画好的新作品（冷启动池）、随机探索。
//   2. 粗排：便宜的分数先砍到几十张。
//   3. 精排：多目标打分：赞、留下（停留明显长、收藏、截图、分享、回看）、秒划，
//      全站行为按贝叶斯平滑（看的人少时不急着下结论），加上他的口味近邻、新鲜度、同族太多就降权。
//   4. 重排：一批里留一部分给冷启动的新作品（他刚赞出来的变体保底露出），一成随机探索，
//      其余按主体打散（同一主体一批一张、最近发过的主体让位）。不够就放宽，再不够从他看过没秒划掉的图里补。
// 只用行为信号和生产记录，不看图、不打标签。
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
  type ArtifactStats,
  artifactStats,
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
type Cand = {
  id: string;
  genome: LatentGenome;
  arm: Arm;
  own: boolean;
  /** 造它的人（谁的线上长出来的）；库存没有 */
  maker: string | null;
  t: Trace;
  subject: string;
  taste: number;
  score: number;
  stats?: ArtifactStats;
};

/** 召回每一路最多拿多少张。 */
const RECALL_PER_CHANNEL = 80;
/** 粗排留下多少张进精排。 */
const COARSE_KEEP = 120;
/** 冷启动：被真人看过不到这么多次的作品算新作品。 */
const COLD_IMP = 3;
/** 一批里留给冷启动新作品的比例；他自己刚赞出来的变体最多保底这么多张。 */
const COLD_SHARE = 0.2;
const OWN_FRESH_MAX = 2;
const EXPLORE = 0.1;
const NEAR_DUP = 0.6;
const SCATTER_RECENT = 30;
/** 按作者打散：一批里同一个人线上造出来的作品最多占这么多（抖音的“同作者打散”）。 */
const MAKER_SHARE = 0.3;

export type Card = {
  id: string;
  factory: string;
  genome: LatentGenome;
  src: string;
};

function subjectOf(g: LatentGenome): string {
  const main = [...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "";
  return (splitPhrases(main)[0] ?? "").toLowerCase();
}

/** 多目标：全站真人的行为，贝叶斯平滑。返回大约 -1..3 的值。 */
function engagement(s: ArtifactStats | undefined): number {
  const imp = s?.imp ?? 0;
  const pLike = ((s?.likes ?? 0) + 0.3) / (imp + 6);
  const pKeep = ((s?.keeps ?? 0) + 1) / (imp + 5);
  const pSkip = ((s?.skips ?? 0) + 1) / (imp + 4);
  return 4 * pLike + 2 * pKeep - 1.5 * pSkip;
}

export async function recommend(
  visitor: string,
  want: number
): Promise<Card[]> {
  if (want <= 0) {
    return [];
  }
  const [judgedAll, shelf, pool, recentGenomes] = await Promise.all([
    recentJudged<LatentGenome>(visitor, 2000),
    shelfFor<LatentGenome>(visitor, LATENT_FACTORY, 400),
    poolFor<LatentGenome>(visitor, LATENT_FACTORY, 300, true),
    recentServedGenomes<LatentGenome>(visitor, SCATTER_RECENT),
  ]);
  const judged = judgedAll.filter((j) => isLatentGenome(j.genome));
  const seen = new Set(judged.map((j) => j.artifactId));

  // ── 1. 召回 ──
  const all: Cand[] = [];
  const ids = new Set<string>();
  const add = (
    id: string,
    genome: unknown,
    arm: Arm,
    own: boolean,
    maker: string | null
  ) => {
    if (ids.has(id) || seen.has(id) || !isLatentGenome(genome)) {
      return;
    }
    ids.add(id);
    all.push({
      id,
      genome,
      arm,
      own,
      maker,
      t: traceOf(genome),
      subject: subjectOf(genome),
      taste: 0,
      score: 0,
    });
  };
  for (const s of shelf) {
    add(s.artifactId, s.genome, s.arm as Arm, s.own, s.maker);
  }
  for (const p of pool) {
    add(p.artifactId, p.genome, "pool", false, p.maker ?? null);
  }
  // 存档身份（old…）名下的作品：清空记忆时转过去的一个人几千张旧线变体。
  // 不参与召回排序，只在新的实在不够、放宽的时候才拿来补。
  const archived = all.filter((c) => c.maker?.startsWith("old"));
  for (const c of archived) {
    all.splice(all.indexOf(c), 1);
  }
  const scores = scoreJudgments(judged);
  const likedTraces = judged
    .filter((j) => (scores.get(j.artifactId) ?? 0) > 0)
    .slice(0, 300)
    .map((j) => traceOf(j.genome));
  const idf = makeIdf([...likedTraces, ...all.map((c) => c.t)]);
  if (likedTraces.length > 0) {
    for (const c of all) {
      c.taste = nearestLiked(c.t, likedTraces, idf);
    }
  }
  const stats = await artifactStats(
    visitor,
    all.map((c) => c.id)
  );
  for (const c of all) {
    c.stats = stats.get(c.id);
  }
  const top = (arr: Cand[], key: (c: Cand) => number) =>
    [...arr].sort((a, b) => key(b) - key(a)).slice(0, RECALL_PER_CHANNEL);
  const recalled = new Map<string, Cand>();
  for (const c of [
    ...top(all, (c) => c.taste),
    ...top(all, (c) => engagement(c.stats)),
    ...top(
      all.filter((c) => (c.stats?.imp ?? 0) < COLD_IMP),
      (c) => -(c.stats?.ageHours ?? 999)
    ),
    ...[...all]
      .sort(() => Math.random() - 0.5)
      .slice(0, RECALL_PER_CHANNEL / 2),
  ]) {
    recalled.set(c.id, c);
  }

  // ── 2. 粗排 ──
  const own = ownShare(judged.filter((j) => !isOldVocab(j.genome)).length);
  const coarse = [...recalled.values()]
    .map((c) => ({
      c,
      s: own * c.taste + (1 - own) * engagement(c.stats) + Math.random() * 1e-3,
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, COARSE_KEEP)
    .map((x) => x.c);

  // ── 3. 精排 ──
  // 同族：池子里同一个主体的作品有多少张（一条线造出的几百张变体），越多越降权，给别的风格让地方。
  const family = new Map<string, number>();
  for (const c of all) {
    family.set(c.subject, (family.get(c.subject) ?? 0) + 1);
  }
  for (const c of coarse) {
    const eng = engagement(c.stats);
    const fresh = 0.3 * Math.exp(-(c.stats?.ageHours ?? 48) / 24);
    const crowd = 0.25 * Math.log(family.get(c.subject) ?? 1);
    c.score =
      own * c.taste + (1 - own) * eng + fresh - crowd + Math.random() * 1e-3;
  }
  coarse.sort((a, b) => b.score - a.score);

  // ── 4. 重排 ──
  const recentSubjects = new Set(
    recentGenomes.filter((g) => isLatentGenome(g)).map(subjectOf)
  );
  const chosen: Cand[] = [];
  const used = new Set<string>();
  const take = (c: Cand) => {
    chosen.push(c);
    used.add(c.subject);
    const i = coarse.indexOf(c);
    if (i >= 0) {
      coarse.splice(i, 1);
    }
  };
  const makerMax = Math.max(1, Math.ceil(want * MAKER_SHARE));
  const byMaker = (m: string | null) =>
    m ? chosen.filter((x) => x.maker === m).length : 0;
  const scattered = (c: Cand) =>
    !used.has(c.subject) &&
    (c.own || byMaker(c.maker) < makerMax) &&
    !recentSubjects.has(c.subject) &&
    !chosen.some((x) => closeness(c.t, x.t, idf) > NEAR_DUP);
  // 冷启动：他自己刚赞出来、还没人看过的变体保底露出（不受打散限制），再给别的新作品一小批。
  const ownFresh = coarse.filter(
    (c) => c.own && c.arm === "mine" && (c.stats?.imp ?? 0) === 0
  );
  for (const c of ownFresh.slice(0, OWN_FRESH_MAX)) {
    take(c);
  }
  const coldN = Math.round(want * COLD_SHARE);
  for (const c of coarse.filter((c) => (c.stats?.imp ?? 0) < COLD_IMP)) {
    if (chosen.length >= coldN) {
      break;
    }
    if (scattered(c)) {
      take(c);
    }
  }
  const exploreN = Math.round(want * EXPLORE);
  for (const c of [...coarse]) {
    if (chosen.length >= want - exploreN) {
      break;
    }
    if (scattered(c)) {
      take(c);
    }
  }
  const rest = all.filter((c) => !chosen.includes(c));
  for (
    let tries = 0;
    chosen.length < want && rest.length > 0 && tries < 200;
    tries++
  ) {
    const c = rest[Math.floor(Math.random() * rest.length)];
    if (scattered(c)) {
      take(c);
      rest.splice(rest.indexOf(c), 1);
    }
  }
  // 放宽打散，用剩下的补。
  for (const c of [
    ...coarse,
    ...rest,
    ...archived.sort(() => Math.random() - 0.5),
  ]) {
    if (chosen.length >= want) {
      break;
    }
    if (!chosen.includes(c)) {
      take(c);
    }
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
          own: false,
          maker: null,
          t: traceOf(r.genome),
          subject: subjectOf(r.genome),
          taste: 0,
          score: 0,
        });
      }
    }
  }
  // 冷启动的不全挤在最前面：整批按分数轻轻打乱顺序，他刚赞出来的变体放在第 2、4 张。
  const ordered = chosen
    .filter((c) => !ownFresh.includes(c))
    .sort(() => Math.random() - 0.5);
  const ownShown = ownFresh.filter((c) => chosen.includes(c));
  for (const [i, c] of ownShown.entries()) {
    ordered.splice(Math.min(ordered.length, 1 + 2 * i), 0, c);
  }
  await markServed(
    visitor,
    ordered.map((c) => ({ artifactId: c.id, arm: c.arm }))
  );
  return ordered.map((c) => ({
    id: c.id,
    factory: LATENT_FACTORY,
    genome: c.genome,
    src: `/api/stream/img/${c.id}`,
  }));
}
