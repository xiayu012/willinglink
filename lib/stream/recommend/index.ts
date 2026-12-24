// 推荐：从公共池（已经画好的作品）里挑下一批。不排出图单、不调 GPU（见 README.md）。
//
// 照抖音公开的“价值模型”（2026-12-15 老板：“彻底的去模仿抖音，不是额外加一些治标的代码”）：
//   一张作品的分 = Σ 预估他会做某个动作的概率 × 这个动作的价值（赞、留下为正，划走为负）。
//   概率怎么估：先当它是一张普通的图，再看真人对这一张的反应，再看他刚才对同一类图的反应。
//   他一直划走的那一类，划走的概率立刻变高，分就掉下去；留下了，分就上来。越近的反应越算数，久了会淡。
// “同一类”只看生产记录：同一个源头往下造的，或者描述里的料大半相同。不看图、不打标签。
// 这些都是现取现算，不给人存档案：没有“个人口味”这个东西，只有“刚才刷的动作”。
//
// 顺序：候选 → 打分 → 打散（同一类隔开）→ 一成探索没刷到过的类 → 不够时换着类补，不拿同一类灌。
import {
  isLatentGenome,
  isMixed,
  LATENT_FACTORY,
  type LatentGenome,
  mainPrompt,
} from "../latent/genome";
import { closeness, makeIdf, type Trace, traceOf } from "../latent/similar";
import {
  COMFY_FACTORY,
  type ComfyGenome,
  isComfyGenome,
} from "../comfy/genome";
import { hostedUrl } from "../recipe/image-host";
import {
  type ArtifactStats,
  artifactStats,
  markServed,
  recentReactions,
  recentServed,
  replayFor,
  rootsOf,
  shelfFor,
} from "../recipe/store";
import type { Arm } from "../recipe/value";
import { makeLikeness } from "../record/traits";
import { splitPhrases } from "../slots/phrases";
import { loadTraits, recordShare } from "./traits";

/**
 * 两种作品都进同一个池子：小模型画的（latent，已经不再画了）和老板 ComfyUI 工作流画的
 * （场记板发布的、批量出图网页排的）。2026-12-24 以前这里只读小模型那种，工作流画的图刷不到。
 * 比“是不是同一类”时，工作流的图当成只有一句提示词、一个种子来看。
 */
type Genome = LatentGenome | ComfyGenome;
const asLatent = (g: Genome): LatentGenome =>
  isComfyGenome(g)
    ? ({
        text: [{ prompt: g.prompt, w: 1 }],
        noise: [{ seed: g.seed, w: 1 }],
      } as unknown as LatentGenome)
    : g;
const factoryOf = (g: Genome) =>
  isComfyGenome(g) ? COMFY_FACTORY : LATENT_FACTORY;
const isGenome = (g: unknown): g is Genome =>
  isComfyGenome(g) || isLatentGenome(g);

/** 认得出是哪一类的东西。 */
type Kin = { id: string; root: string; subject: string; t: Trace };
type Cand = Kin & {
  id: string;
  genome: Genome;
  arm: Arm;
  score: number;
  /** 他刚才对同一类有过多少反应（越近越多算） */
  felt: number;
};

/** 每个动作值多少。 */
const VALUE = { like: 4, keep: 2, skip: -1.5 };
/** 没人看过的图，先当它是这样的。PRIOR_N：要多少次真实反应才压得过这个假设。 */
const PRIOR = { like: 0.05, keep: 0.2, skip: 0.25 };
const PRIOR_N = 3;
/** 他的反应每隔这么多张，分量减半。 */
const HALF_LIFE = 80;
/** 他对同一类又有了这么多次新反应，旧的那次分量就减半：先赞过、后来连着划走，听后来的。 */
const KIND_HALF_LIFE = 2;
/** 描述里的料重合到这个程度，才算同一类。 */
const SAME_KIND = 0.4;
/** 同一类至少隔这么多张才再出现一次。 */
const KIND_GAP = 10;
const EXPLORE = 0.1;

export type Card = {
  id: string;
  factory: string;
  genome: null;
  src: string;
};

const kin = (id: string, g: Genome, roots: Map<string, string>): Kin => ({
  id,
  root: roots.get(id) ?? id,
  subject: (splitPhrases(mainPrompt(asLatent(g)))[0] ?? "").toLowerCase(),
  t: traceOf(asLatent(g)),
});

function shuffled<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export async function recommend(
  visitor: string,
  want: number
): Promise<Card[]> {
  if (want <= 0) {
    return [];
  }
  const usable = (g: unknown): g is Genome =>
    isComfyGenome(g) || (isLatentGenome(g) && !isMixed(g));

  // ── 候选 ── 池子里他没看过的。旧提示词来源画的、存档里的旧图排在新图后面。
  const [latentShelf, comfyShelf, reactionsAll, servedAll] = await Promise.all([
    shelfFor<Genome>(visitor, LATENT_FACTORY, 400),
    shelfFor<Genome>(visitor, COMFY_FACTORY, 400),
    recentReactions<Genome>(visitor),
    recentServed<Genome>(visitor, KIND_GAP),
  ]);
  const shelf = [...latentShelf, ...comfyShelf].filter((s) => usable(s.genome));
  const reactions = reactionsAll.filter((r) => isGenome(r.genome));
  const served = servedAll.filter((r) => isGenome(r.genome));
  // 一小部分批次多看一样东西：两份生产记录有多像（traits.ts）。其它步骤一模一样。
  const share = recordShare();
  const trial = Math.random() < share;
  const [roots, stats, traits] = await Promise.all([
    rootsOf([
      ...new Set([
        ...shelf.map((s) => s.artifactId),
        ...reactions.map((r) => r.id),
        ...served.map((r) => r.id),
      ]),
    ]),
    artifactStats(shelf.map((s) => s.artifactId)),
    trial
      ? loadTraits([
          ...shelf.map((s) => ({ id: s.artifactId, genome: s.genome })),
          ...reactions,
          ...served,
        ])
      : null,
  ]);
  const felt = reactions.map((r) => kin(r.id, r.genome, roots));
  const cands = shelf.map((s) => ({
    ...kin(s.artifactId, s.genome, roots),
    genome: s.genome,
    arm: s.arm,
    old: s.oldSource || Boolean(s.maker?.startsWith("old")),
    score: 0,
    felt: 0,
  }));
  const idf = makeIdf([...cands, ...felt].map((c) => c.t));
  const recordLikeness = traits && makeLikeness([...traits.values()]);
  const likeness = (a: Kin, b: Kin) => {
    if (a.root === b.root) {
      return 1;
    }
    const near = closeness(a.t, b.t, idf);
    return recordLikeness
      ? Math.max(near, recordLikeness(traits.get(a.id), traits.get(b.id)))
      : near;
  };

  // ── 打分 ──
  // 他平常一张看多久（中位数）：比这短就是划走，短一半以上就是完全不想看；长一倍以上算留下。
  const dwell = reactions.map((r) => r.dwellMs).sort((a, b) => a - b);
  const usual = Math.max(300, dwell[dwell.length >> 1] ?? 1000);
  const said = reactions.map((r, i) => {
    const keep = r.kept || r.dwellMs >= 2 * usual;
    return {
      w: 0.5 ** (i / HALF_LIFE),
      like: r.liked ? 1 : 0,
      keep: keep ? 1 : 0,
      skip: keep
        ? 0
        : Math.max(0, Math.min(1, (usual - r.dwellMs) / (0.5 * usual))),
    };
  });
  const score = (c: (typeof cands)[number], s: ArtifactStats | undefined) => {
    let n = s?.imp ?? 0;
    let like = s?.likes ?? 0;
    let keep = s?.keeps ?? 0;
    let skip = s?.skips ?? 0;
    let newer = 0;
    for (const [i, k] of felt.entries()) {
      const near = likeness(c, k);
      if (near < SAME_KIND) {
        continue;
      }
      const w = near * said[i].w * 0.5 ** (newer / KIND_HALF_LIFE);
      newer += near;
      c.felt += w;
      n += w;
      like += w * said[i].like;
      keep += w * said[i].keep;
      skip += w * said[i].skip;
    }
    const p = (seen: number, prior: number) =>
      (seen + PRIOR_N * prior) / (n + PRIOR_N);
    return (
      VALUE.like * p(like, PRIOR.like) +
      VALUE.keep * p(keep, PRIOR.keep) +
      VALUE.skip * p(skip, PRIOR.skip) +
      // 新画的先给一点机会（冷启动），一天内淡掉。
      0.3 * Math.exp(-(s?.ageHours ?? 48) / 24) +
      // 没人看过、他也没反应过的图分数都一样，加一点随机。
      Math.random() * 0.1
    );
  };
  for (const c of cands) {
    c.score = score(c, stats.get(c.id));
  }
  cands.sort((a, b) => b.score - a.score);

  // ── 打散 ── 同一类的隔开，按最近发过的 KIND_GAP 张算，不只看这一批。
  const line: Kin[] = served.map((r) => kin(r.id, r.genome, roots)).reverse();
  const chosen: { id: string; genome: Genome; arm: Arm }[] = [];
  const apart = (c: Kin) =>
    !line
      .slice(-KIND_GAP)
      .some((x) => x.subject === c.subject || likeness(x, c) >= SAME_KIND);
  const has = (id: string) => chosen.some((x) => x.id === id);
  const take = (c: Cand) => {
    chosen.push({ id: c.id, genome: c.genome, arm: c.arm });
    line.push(c);
  };
  const fresh = cands.filter((c) => !c.old);
  const old = cands.filter((c) => c.old);
  // 探索：从他最近没反应过的类里随机来一张，一直划走的类不会从这里钻回来。
  const unknown = shuffled(fresh.filter((c) => c.felt < 0.5));
  const next = (list: Cand[], ok: (c: Cand) => boolean) =>
    list.find((c) => !has(c.id) && ok(c));
  while (chosen.length < want) {
    const c =
      (Math.random() < EXPLORE ? next(unknown, apart) : undefined) ??
      next(fresh, apart) ??
      next(old, apart);
    if (!c) {
      break;
    }
    take(c);
  }

  // ── 不断档 ── 隔得开的都发完了：先重放他以前没划走的，还不够才按分数放宽。
  if (chosen.length < want) {
    const again = [
      ...(await replayFor<Genome>(visitor, LATENT_FACTORY, 60)),
      ...(await replayFor<Genome>(visitor, COMFY_FACTORY, 60)),
    ];
    const more = again.filter((r) => usable(r.genome));
    const theirs = await rootsOf(more.map((r) => r.artifactId));
    for (const r of more) {
      const k = kin(r.artifactId, r.genome, theirs);
      if (chosen.length < want && !has(r.artifactId) && apart(k)) {
        chosen.push({ id: r.artifactId, genome: r.genome, arm: "control" });
        line.push(k);
      }
    }
  }
  for (const c of cands) {
    if (chosen.length >= want) {
      break;
    }
    if (!has(c.id)) {
      take(c);
    }
  }
  await markServed(
    visitor,
    chosen.map((c) => ({ artifactId: c.id, arm: c.arm })),
    share > 0 ? (traits ? "record" : "base") : null
  );
  return chosen.map((c) => ({
    id: c.id,
    factory: factoryOf(c.genome),
    // 提示词不发给手机：手机只要图，发了等于把提示词给所有人看
    genome: null,
    src: hostedUrl(c.id) ?? `/api/stream/img/${c.id}`,
  }));
}
