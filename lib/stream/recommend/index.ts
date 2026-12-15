// 推荐：从公共池（已经画好的作品）里挑下一批。不排出图单、不调 GPU（见 README.md）。
//
// 没有“个人口味”这回事（老板 2026-12-15：“不要再搞这个个人口味这个事情了……保持原生的这种干净的代码”）：
// 不给人建档案、不算谁喜欢什么。只看每一张作品自己被真人刷过之后的表现，所有人面对的是同一个池子。
//   1. 候选：池子里他没看过的。
//   2. 排序：这张作品的表现（赞、留下、秒划，看的人少时不急着下结论）+ 新鲜 − 同主体太多。
//   3. 打散：同主体、同作者、过程几乎一样的不挤在一批里；留一成随机。
//   4. 不够就放宽；再不够，从他看过、没秒划掉的图里补，不断档。
import {
  isLatentGenome,
  isMixed,
  LATENT_FACTORY,
  type LatentGenome,
  mainPrompt,
} from "../latent/genome";
import { closeness, makeIdf, type Trace, traceOf } from "../latent/similar";
import {
  type ArtifactStats,
  artifactStats,
  markServed,
  recentServedGenomes,
  replayFor,
  shelfFor,
} from "../recipe/store";
import type { Arm } from "../recipe/value";
import { splitPhrases } from "../slots/phrases";

type Cand = {
  id: string;
  genome: LatentGenome;
  arm: Arm;
  /** 谁留下的那一张往下造出来的；库存没有 */
  maker: string | null;
  t: Trace;
  subject: string;
  score: number;
};

const EXPLORE = 0.1;
const NEAR_DUP = 0.6;
const SCATTER_RECENT = 30;
/** 一批里同一个作者的作品最多占这么多（抖音的“同作者打散”）。 */
const MAKER_SHARE = 0.3;

export type Card = {
  id: string;
  factory: string;
  genome: LatentGenome;
  src: string;
};

const subjectOf = (g: LatentGenome) =>
  (splitPhrases(mainPrompt(g))[0] ?? "").toLowerCase();

/** 一张作品被真人刷过之后的表现，贝叶斯平滑。 */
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
  const [shelf, recentGenomes] = await Promise.all([
    shelfFor<LatentGenome>(visitor, LATENT_FACTORY, 400),
    recentServedGenomes<LatentGenome>(visitor, SCATTER_RECENT),
  ]);

  // ── 1. 候选 ── 旧提示词来源画的、存档里的旧图只拿来垫底。
  const pool: Cand[] = [];
  const backstop: Cand[] = [];
  for (const s of shelf) {
    if (!isLatentGenome(s.genome) || isMixed(s.genome)) {
      continue;
    }
    (s.oldSource || s.maker?.startsWith("old") ? backstop : pool).push({
      id: s.artifactId,
      genome: s.genome,
      arm: s.arm,
      maker: s.maker,
      t: traceOf(s.genome),
      subject: subjectOf(s.genome),
      score: 0,
    });
  }

  // ── 2. 排序 ──
  const stats = await artifactStats(pool.map((c) => c.id));
  const family = new Map<string, number>();
  for (const c of pool) {
    family.set(c.subject, (family.get(c.subject) ?? 0) + 1);
  }
  for (const c of pool) {
    const s = stats.get(c.id);
    c.score =
      engagement(s) +
      0.3 * Math.exp(-(s?.ageHours ?? 48) / 24) -
      0.25 * Math.log(family.get(c.subject) ?? 1) +
      // 没人看过的新图分数都一样，加一点随机，免得总是最新的几张排在最前。
      Math.random() * 0.1;
  }
  pool.sort((a, b) => b.score - a.score);

  // ── 3. 打散 ──
  const idf = makeIdf(pool.map((c) => c.t));
  const recentSubjects = new Set(
    recentGenomes.filter((g) => isLatentGenome(g)).map(subjectOf)
  );
  const makerMax = Math.max(1, Math.ceil(want * MAKER_SHARE));
  const chosen: Cand[] = [];
  const scattered = (c: Cand) =>
    !chosen.includes(c) &&
    !recentSubjects.has(c.subject) &&
    (!c.maker || chosen.filter((x) => x.maker === c.maker).length < makerMax) &&
    !chosen.some(
      (x) => x.subject === c.subject || closeness(c.t, x.t, idf) > NEAR_DUP
    );
  const fill = (from: Cand[], upTo: number, ok: (c: Cand) => boolean) => {
    for (const c of from) {
      if (chosen.length >= upTo) {
        return;
      }
      if (ok(c)) {
        chosen.push(c);
      }
    }
  };
  const shuffled = <T>(list: T[]) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  fill(pool, want - Math.round(want * EXPLORE), scattered);
  fill(shuffled(pool), want, scattered);

  // ── 4. 不断档 ──
  fill([...pool, ...shuffled(backstop)], want, (c) => !chosen.includes(c));
  const cards: { id: string; genome: LatentGenome; arm: Arm }[] = [...chosen];
  if (cards.length < want) {
    for (const r of await replayFor<LatentGenome>(
      visitor,
      LATENT_FACTORY,
      want - cards.length
    )) {
      if (
        isLatentGenome(r.genome) &&
        !isMixed(r.genome) &&
        !cards.some((x) => x.id === r.artifactId)
      ) {
        cards.push({ id: r.artifactId, genome: r.genome, arm: "control" });
      }
    }
  }
  const ordered = shuffled(cards);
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
