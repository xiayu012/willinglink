// 推荐：从公共池（已经画好的作品）里给他挑下一批。不排出图单、不调 GPU（见 README.md）。
//
// 照抖音公开的推荐机制分四段（2026-12-15 老板：“深入理解抖音的推荐机制，很大程度上模仿”）：
//   1. 召回：多路从池子里捞候选：口味近邻、全站表现好的、刚画好的新作品（冷启动池）、随机探索。
//   2. 粗排：便宜的分数先砍到几十张。
//   3. 精排：多目标打分：赞、留下（停留明显长、收藏、截图、分享、回看）、秒划，
//      全站行为按贝叶斯平滑（看的人少时不急着下结论），加上他的口味近邻、新鲜度、同族太多就降权。
//   4. 重排：一成随机探索，其余按主体打散（同一主体一批一张、最近发过的主体让位、同一人线上的最多三成）。
//      不够就放宽，再不够从他看过没秒划掉的图里补。
// 生产出来的图（他赞出来的变体、库存）没有任何保底位置、没有配额（老板 2026-12-15：“自然而然的刷到生产的东西”），
// 和池子里别的图一样，只靠召回和排序被挑中；新图只在精排里有一点新鲜度加分（抖音的冷启动小流量）。
// 只用行为信号和生产记录，不看图、不打标签。
import {
  isLatentGenome,
  isMixed,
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
  /** 旧提示词来源画的（2026-12-15 换来源之前），只拿来垫底 */
  oldSource?: boolean;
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

/** 一类图要看过大约这么多张，他自己的留下率才说了算；看得少时往他的平均水平收。 */
const KIND_PRIOR = 20;

const kindOf = (c: { own?: boolean; arm: string }) => (c.own ? "own" : c.arm);

/**
 * 学他自己的记录（老板 2026-12-15：“要让这个生产出来的东西经过一下推荐算法的竞争”）：
 * 每一类图（从他赞过的图造出来的、别人留下的、库存）他留下的比例比他的平均高多少，高的加分、低的减分。
 * 没有保底位置、没有固定占比：他开始划走哪一类，那一类自己就少下去。
 */
function kindLift(
  judged: { artifactId: string; own?: boolean; arm: string }[],
  scores: Map<string, number>
): (c: { own?: boolean; arm: string }) => number {
  const by = new Map<string, { n: number; kept: number }>();
  let n = 0;
  let kept = 0;
  for (const j of judged) {
    const k = kindOf(j);
    const e = by.get(k) ?? { n: 0, kept: 0 };
    const keep = (scores.get(j.artifactId) ?? 0) >= 1 ? 1 : 0;
    e.n += 1;
    e.kept += keep;
    n += 1;
    kept += keep;
    by.set(k, e);
  }
  const mean = (kept + 1) / (n + 10);
  return (c) => {
    const e = by.get(kindOf(c)) ?? { n: 0, kept: 0 };
    const rate = (e.kept + KIND_PRIOR * mean) / (e.n + KIND_PRIOR);
    return Math.max(-0.5, Math.min(0.5, 0.5 * Math.log2(rate / mean)));
  };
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
    maker: string | null,
    oldSource = false
  ) => {
    if (
      ids.has(id) ||
      seen.has(id) ||
      !isLatentGenome(genome) ||
      isMixed(genome)
    ) {
      return;
    }
    ids.add(id);
    all.push({
      id,
      genome,
      arm,
      own,
      maker,
      oldSource,
      t: traceOf(genome),
      subject: subjectOf(genome),
      taste: 0,
      score: 0,
    });
  };
  for (const s of shelf) {
    add(s.artifactId, s.genome, s.arm as Arm, s.own, s.maker, s.oldSource);
  }
  for (const p of pool) {
    add(p.artifactId, p.genome, "pool", false, p.maker ?? null);
  }
  // 存档身份（old…）名下的作品：清空记忆时转过去的一个人几千张旧线变体。
  // 不参与召回排序，只在新的实在不够、放宽的时候才拿来补。
  // 旧提示词来源画的图也一样（老板 2026-12-15：“走b。不走a”）。
  const archived = all.filter((c) => c.oldSource || c.maker?.startsWith("old"));
  for (const c of archived) {
    all.splice(all.indexOf(c), 1);
  }
  const scores = scoreJudgments(judged);
  // judged 从旧到新，所以取末尾的 300 张才是最近的。以前写成 slice(0, 300)，拿的是最早的 300 张：
  // 刷得越多越不知道他现在喜欢什么（2026-12-15 用他的记录考过：猜他会赞哪张 AUC 0.46，等于瞎猜）。
  // 只认他明确留下的（赞、收藏、截图、分享），考出来比连停留久的也算（0.70）更准（0.75）；一张都没有才退而用停留久的。
  const explicit = judged.filter(
    (j) => j.liked || j.saved || j.captured || j.shared
  );
  const likedTraces = (
    explicit.length > 0
      ? explicit
      : judged.filter((j) => (scores.get(j.artifactId) ?? 0) > 0)
  )
    .slice(-300)
    .map((j) => traceOf(j.genome));
  const idf = makeIdf([...likedTraces, ...all.map((c) => c.t)]);
  if (likedTraces.length > 0) {
    for (const c of all) {
      c.taste = nearestLiked(c.t, likedTraces, idf);
      // 直接拿他留下的图当来料画的，过程上天然就近（只看生产记录，不看图）。
      if (c.genome.refs?.some((r) => (scores.get(r) ?? 0) > 0)) {
        c.taste = Math.max(c.taste, 0.5);
      }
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
  const lift = kindLift(judged, scores);
  const coarse = [...recalled.values()]
    .map((c) => ({
      c,
      s:
        own * c.taste +
        (1 - own) * engagement(c.stats) +
        lift(c) +
        Math.random() * 1e-3,
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, COARSE_KEEP)
    .map((x) => x.c);

  // ── 3. 精排 ──
  // 同族：池子里同一个主体的作品有多少张（一条线造出的几百张变体），越多越降权，给别的风格让地方。
  const family = new Map<string, number>();
  // 他自己的变体天生同主体，不因此扣分，只靠他留不留来决定多少。
  for (const c of all.filter((x) => !x.own)) {
    family.set(c.subject, (family.get(c.subject) ?? 0) + 1);
  }
  for (const c of coarse) {
    const eng = engagement(c.stats);
    const fresh = 0.3 * Math.exp(-(c.stats?.ageHours ?? 48) / 24);
    const crowd = c.own ? 0 : 0.25 * Math.log(family.get(c.subject) ?? 1);
    c.score =
      own * c.taste +
      (1 - own) * eng +
      lift(c) +
      fresh -
      crowd +
      Math.random() * 1e-3;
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
    byMaker(c.maker) < makerMax &&
    !recentSubjects.has(c.subject) &&
    !chosen.some((x) => closeness(c.t, x.t, idf) > NEAR_DUP);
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
        !isMixed(r.genome) &&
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
  // 顺序整批打乱：生产出来的图和别的图一样混在里面，不固定位置。
  const ordered = chosen.sort(() => Math.random() - 0.5);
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
