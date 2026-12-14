// 「交出判断，领下一批」：信息流唯一的接口。
// 浏览器把刚刷过的判断交上来，服务器先存下（记进料账），再用他的料账组合生产、
// 加上公共池里别人的判断造出的作品、加上随机对照，混成下一批还给他。
// want = 0 时只存判断不生产（页面关闭时用 sendBeacon 发的最后一批）。

import { randomUUID } from "node:crypto";
import { after, NextResponse } from "next/server";
import {
  isLatentGenome,
  isOldVocab,
  LATENT_FACTORY,
  type LatentGenome,
} from "@/lib/stream/latent/genome";
import { closeness, makeIdf, nearestLiked, type Trace, traceOf } from "@/lib/stream/latent/similar";
import { scoreJudgments } from "@/lib/stream/recipe/value";
import { ownShare } from "@/lib/stream/slots/compose";
import { produceLatentBatch } from "@/lib/stream/latent/produce";
import { latentConfigured, latentDailyCap } from "@/lib/stream/latent/render";
import {
  asyncRender,
  backlogOf,
  childrenQueued,
  dispatch,
  dropQueued,
  enqueueBatch,
  pump,
  readyOwn,
} from "@/lib/stream/queue";
import { lineOf } from "@/lib/stream/latent/line";
import type { Factory } from "@/lib/stream/recipe/factory";
import { proceduralFactory } from "@/lib/stream/recipe/procedural";
import {
  DEFAULT_PRODUCE,
  type Planned,
  produceBatch,
} from "@/lib/stream/recipe/produce";
import { promptFactory } from "@/lib/stream/recipe/prompt";
import { dailyImageCap } from "@/lib/stream/recipe/render-image";
import {
  imagesToday,
  keptByOthers,
  readyChildrenOf,
  recentServedGenomes,
  markServed,
  poolFor,
  producedToday,
  recentJudged,
  recordJudgments,
  saveBatch,
  shelfFor,
} from "@/lib/stream/recipe/store";
import type { Judgment } from "@/lib/stream/recipe/value";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VISITOR = /^[a-z0-9-]{8,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** 一个浏览器一天最多生产这么多张（刷得再快也够用，防止被脚本刷爆）。 */
// 一个人一天最多发多少张（防刷）。老板一天能刷几千张，3000 太紧，额度满了浏览器就只能显示程序画的图形。
const DAILY_CAP = 20000;
/** 他自己的管线（排着的 + 出好没刷的）不到这个数就再排一批新单。 */
// 他自己的缓冲：排着的 + 画好没刷的，到这么多就不再排。
// 按一般人刷一张 2~3 秒、一张从投递到画好 15~30 秒算，30 张够刷一分多钟，赞了新的一张也能马上续上。
const PIPELINE_TARGET = 30;
/** 一次排多少张新单。 */
const BATCH_PLAN = 10;

function cleanJudgment(raw: unknown): Judgment | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const j = raw as Record<string, unknown>;
  const dwell = Number(j.dwellMs);
  if (typeof j.artifactId !== "string" || !UUID.test(j.artifactId)) {
    return null;
  }
  if (!Number.isFinite(dwell) || dwell < 0) {
    return null;
  }
  const velocity = Number(j.velocity);
  return {
    artifactId: j.artifactId,
    dwellMs: Math.min(dwell, 10 * 60 * 1000),
    velocity: Number.isFinite(velocity) ? Math.min(Math.abs(velocity), 50) : 0,
    liked: j.liked === true,
    saved: j.saved === true,
    shared: j.shared === true,
    revisited: j.revisited === true,
    captured: j.captured === true,
  };
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 64_000) {
      return NextResponse.json({ error: "too large" }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const visitor = typeof body.visitor === "string" ? body.visitor : "";
  if (!VISITOR.test(visitor)) {
    return NextResponse.json({ error: "bad visitor" }, { status: 400 });
  }
  const judgments = (Array.isArray(body.judgments) ? body.judgments : [])
    .slice(0, 100)
    .map(cleanJudgment)
    .filter((j): j is Judgment => j !== null);
  const want = Math.max(0, Math.min(20, Number(body.want ?? 10) || 0));

  const startedAt = Date.now();
  try {
    await recordJudgments(visitor, judgments);
    if (want === 0) {
      return NextResponse.json({ items: [] });
    }
    if ((await producedToday(visitor)) > DAILY_CAP) {
      return NextResponse.json({ items: [] }, { status: 429 });
    }
    // 自己的出图服务开着就用它（直接改出图过程）；否则网关出图；额度都用完了退回程序画图。
    // 出图额度用完了也照样发现成的图（不退回程序画的圆圈），只是不再排新单。
    if (latentConfigured()) {
      const canProduce =
        (await imagesToday(LATENT_FACTORY)).planned < latentDailyCap();
      const fill = Math.max(0, Math.min(20, Number(body.fill ?? want) || 0));
      const result = await produceLatent(
        visitor,
        fill,
        canProduce,
        new Set(judgments.map((j) => j.artifactId))
      );
      // 响应发出去之后接着把队列往前推（不让刷的人等）。
      // 一张图最多画约 43 秒；只在函数剩余时间够画完一张时才领新单，免得整个请求超过 60 秒被掐掉。
      const elapsed = Date.now() - startedAt;
      // 异步：只把最该画的单子投给 RunPod（一秒内），画好由 /api/stream/done 回调；不在这里守着等。
      after(() =>
        asyncRender()
          ? dispatch().then(() => undefined)
          : pump(Math.max(0, 55_000 - 45_000 - elapsed))
      );
      return NextResponse.json(result);
    }
    const useImages =
      dailyImageCap() > 0 &&
      (await imagesToday(promptFactory.id)).planned < dailyImageCap();
    const items = useImages
      ? await produceFor(promptFactory, visitor, want)
      : await produceFor(proceduralFactory, visitor, want);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("[stream/next]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}

/** 用这个工厂给他生产一批：读他的判断和公共池，组合、存下。不把来源（mine / pool / control）发给浏览器。 */
async function produceFor<G>(
  factory: Factory<G>,
  visitor: string,
  want: number
) {
  const [judged, pool] = await Promise.all([
    recentJudged<G>(visitor, 2000),
    poolFor<G>(visitor, factory.id, 500),
  ]);
  const planned = produceBatch(
    factory,
    judged.filter((j) => factory.isGenome(j.genome)),
    pool.filter((p) => factory.isGenome(p.genome)),
    Math.random,
    { ...DEFAULT_PRODUCE, batch: want }
  );
  const saved = await saveBatch(
    visitor,
    factory.id,
    planned,
    factory.claim?.bind(factory)
  );
  return saved.map((i) => ({
    id: i.id,
    factory: factory.id,
    genome: i.genome,
    // 程序画图在浏览器里照配方画；真图从图片地址取。
    src:
      factory.id === promptFactory.id ? `/api/stream/img/${i.id}` : undefined,
  }));
}

/**
 * 出图过程工厂。刷和生成分开：
 * - 发给他的永远是「已经出好图」的作品（自己的孩子优先，其次别人留下的、现成的）；
 * - 他的判断只负责往生产队列里排新单（lib/stream/queue.ts），出好了下次就在他的架子上。
 */
async function produceLatent(
  visitor: string,
  fill: number,
  canProduce = true,
  justJudged: Set<string> = new Set()
) {
  const [judged, pool, backlogNow, readyOwnCount] = await Promise.all([
    recentJudged<LatentGenome>(visitor, 2000),
    poolFor<LatentGenome>(visitor, LATENT_FACTORY, 500, true),
    backlogOf(visitor),
    readyOwn(visitor, LATENT_FACTORY),
  ]);
  let backlog = backlogNow;
  // 他这一下刚留下了一张（成了新线头）：旧方向的排队单作废，马上从这张往下造，插到最前面。
  const line = lineOf(judged.filter((j) => isLatentGenome(j.genome)));
  let freshHead = line !== null && line.explicit && justJudged.has(line.headId);
  if (canProduce && line && freshHead) {
    backlog -= await dropQueued(visitor, line.headId);
    // 这张的下一代已经排上了（同一个赞又带过来一次），不再重复排。
    if (await childrenQueued(visitor, line.headId)) {
      freshHead = false;
    }
  }
  // 他自己的管线（排着的 + 已出好没刷的）不到水位才排新单，别人轮询时不重复排。
  let planned: Planned<LatentGenome>[] = [];
  if (canProduce && (freshHead || backlog + readyOwnCount < PIPELINE_TARGET)) {
    planned = produceLatentBatch(
      judged.filter((j) => isLatentGenome(j.genome)),
      pool.filter((p) => isLatentGenome(p.genome)),
      Math.random,
      { ...DEFAULT_PRODUCE, batch: BATCH_PLAN }
    );
  }
  const poolPicks = planned.filter((p) => p.source === "pool");
  const fresh = planned.filter(
    (p): p is Extract<Planned<LatentGenome>, { source: "new" }> =>
      p.source === "new"
  );
  await enqueueBatch(
    visitor,
    LATENT_FACTORY,
    fresh.map((f) => ({
      id: randomUUID(),
      genome: f.genome,
      arm: f.arm,
      maker: f.arm === "mine" ? visitor : null,
      parents: f.parents ?? [],
      urgent: freshHead && f.parents?.[0] === line?.headId,
    }))
  );

  // 发货：他自己的孩子出好了就全发（最多 10 张，不占库存额度）；
  // 库存（fit 排过的池子作品，再是架子上别人的）只补到浏览器说的 fill 张。
  const items: {
    artifactId: string;
    genome: LatentGenome;
    arm: "mine" | "pool" | "control";
  }[] = [];
  const taken = new Set<string>();
  // 架子是随机一把候选，不是先进先出的队：按「和他留下的作品多像」排序，像的先发。
  let shelfRaw = await shelfFor<LatentGenome>(visitor, LATENT_FACTORY, 120);
  // 刚进来、架子是空的（该看的都看过或刚发过）：宁可放他没判断过的旧图，也不让屏幕黑着等 GPU。
  if (shelfRaw.length < 6 && fill >= 10) {
    shelfRaw = await shelfFor<LatentGenome>(visitor, LATENT_FACTORY, 120, true);
  }
  // 他留下的每一张图本身当种子，候选离他留下的哪一张最近就排前面（近邻召回，不打分）。
  const likedScores = scoreJudgments(judged.filter((j) => isLatentGenome(j.genome)));
  const likedTraces = judged
    .filter((j) => (likedScores.get(j.artifactId) ?? 0) > 0 && isLatentGenome(j.genome))
    .slice(0, 300)
    .map((j) => traceOf(j.genome as LatentGenome));
  const candTraces = shelfRaw.map((s) =>
    isLatentGenome(s.genome) ? traceOf(s.genome) : null
  );
  const idf = makeIdf([...likedTraces, ...(candTraces.filter(Boolean) as Trace[])]);
  const shelf = shelfRaw
    .map((s, i) => ({
      s,
      f:
        (candTraces[i] && likedTraces.length > 0
          ? nearestLiked(candTraces[i] as Trace, likedTraces, idf)
          : 0) + Math.random() * 1e-3,
    }))
    .sort((a, b) => b.f - a.f)
    .map((x) => x.s);
  // 一个池子，不排队：他自己的孩子、池子里别人留下的、架子上的现成作品放在一起，
  // 每张只看「离他留下的哪张最近」；孩子不是单独一条队。
  // 取的时候：一批里别放一堆差不多的（和已选的太近就压后），再留一小部分随机探索。
  const seenIds = new Set<string>();
  const cands: { id: string; genome: LatentGenome; arm: "mine" | "pool" | "control"; f: number; t: Trace }[] = [];
  // 同一句描述画出来的图大同小异：他看过的描述不再发，一批里同一句描述也只发一张。
  const mainPrompt = (g: LatentGenome) =>
    ([...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "").trim().toLowerCase();
  const seenPrompts = new Set(
    judged.filter((j) => isLatentGenome(j.genome)).map((j) => mainPrompt(j.genome as LatentGenome))
  );
  const candPrompts = new Set<string>();
  const skipped: { id: string; genome: LatentGenome; arm: "mine" | "pool" | "control" }[] = [];
  const addCand = (id: string, genome: unknown, arm: "mine" | "pool" | "control") => {
    if (seenIds.has(id) || !isLatentGenome(genome)) return;
    const key = mainPrompt(genome);
    if (seenPrompts.has(key) || candPrompts.has(key)) {
      skipped.push({ id, genome, arm });
      return;
    }
    candPrompts.add(key);
    seenIds.add(id);
    const t = traceOf(genome);
    const f = likedTraces.length > 0 ? nearestLiked(t, likedTraces, idf) : 0;
    cands.push({ id, genome, arm, f, t });
  };
  for (const s of shelfRaw) addCand(s.artifactId, s.genome, s.arm as "mine" | "pool" | "control");
  for (const p of poolPicks) if (p.source === "pool") addCand(p.artifactId, p.genome, "pool");
  // 库存实在不够时，宁可放重复描述的，也不让屏幕黑着。
  if (cands.length < Math.min(6, fill)) {
    for (const k of skipped) {
      if (seenIds.has(k.id)) continue;
      seenIds.add(k.id);
      const t = traceOf(k.genome);
      cands.push({ ...k, f: likedTraces.length > 0 ? nearestLiked(t, likedTraces, idf) : 0, t });
    }
  }
  // 两本账：他判断得少时，多按全站真人留下得多的排（像新用户先看热门）；他判断得越多，越按离他留下的哪张最近排。
  const own = ownShare(
    judged.filter((j) => isLatentGenome(j.genome) && !isOldVocab(j.genome as LatentGenome)).length
  );
  const kept = await keptByOthers(visitor, cands.map((c) => c.id));
  for (const c of cands) {
    const k = kept.get(c.id);
    // 看的人少时别急着下结论：先验当作 4 个人看过、1 个人留下。
    const world = ((k?.kept ?? 0) + 1) / ((k?.seen ?? 0) + 4);
    c.f = own * c.f + (1 - own) * world;
  }
  const ownReady = shelfRaw.filter((s) => s.own && s.arm === "mine").length;
  const total = fill + Math.min(10, ownReady);
  // 一成随机：给没人看过的作品一个被看见的机会。
  const exploreN = Math.round(total * 0.1);
  const chosen: typeof cands = [];
  // 他那条线的线头刚画好的下一代先发：赞了一张，紧接着就刷到从它往下造的。
  if (line) {
    const kids = await readyChildrenOf<LatentGenome>(visitor, line.headId, Math.max(3, Math.ceil(total / 2)));
    for (const k of kids) {
      if (chosen.some((x) => x.id === k.artifactId) || !isLatentGenome(k.genome)) continue;
      chosen.push({ id: k.artifactId, genome: k.genome, arm: "mine", f: 1, t: traceOf(k.genome) });
    }
    // 同一批里不要全是线头的孩子挤在一起：最多一半。
    chosen.splice(Math.ceil(total / 2));
  }
  const left = cands.filter((c) => !chosen.some((x) => x.id === c.id));
  // 最近刚发过的也算进去：一条线的兄弟别跨批一批两张地连着刷屏（他自己线头的孩子不受限，上面已排好）。
  const subjectOf = (g: LatentGenome) =>
    (([...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "").split(/[,;\n]/)[0] ?? "")
      .trim()
      .toLowerCase();
  const recent = (await recentServedGenomes<LatentGenome>(visitor, 30))
    .filter((g) => isLatentGenome(g))
    .map((g) => ({ t: traceOf(g), head: subjectOf(g) }));
  while (chosen.length < total - exploreN && left.length > 0) {
    let bi = 0;
    let bv = -Infinity;
    for (let i = 0; i < left.length; i++) {
      const c = left[i];
      const near = chosen.map((x) => closeness(c.t, x.t, idf));
      const crowd = near.reduce((m, x) => Math.max(m, x), 0);
      // 几乎一样的（同一条线上的兄弟）一批里最多两张，别让一条线刷屏（他自己线头的孩子另算，在前面已经排好）。
      // 兄弟：过程很像，或者描述的第一段（主体）一模一样（同一条线上只换了后面的料）。
      const head = subjectOf(c.genome);
      const twins =
        chosen.filter((x, k) => near[k] > 0.5 || subjectOf(x.genome) === head).length +
        recent.filter((r) => closeness(c.t, r.t, idf) > 0.5 || r.head === head).length;
      const v = (twins >= 2 ? -1 : c.f * (1 - 0.6 * crowd)) + Math.random() * 1e-3;
      if (v > bv) {
        bv = v;
        bi = i;
      }
    }
    chosen.push(left.splice(bi, 1)[0]);
  }
  // 一成随机探索也别挑到已经刷屏的那条线上。
  const isTwin = (c: (typeof cands)[number]) => {
    const head = subjectOf(c.genome);
    return (
      chosen.filter((x) => subjectOf(x.genome) === head).length +
        recent.filter((r) => r.head === head).length >=
      2
    );
  };
  while (chosen.length < total && left.length > 0) {
    const fresh = left.filter((c) => !isTwin(c));
    const from = fresh.length > 0 ? fresh : left;
    const c = from[Math.floor(Math.random() * from.length)];
    left.splice(left.indexOf(c), 1);
    chosen.push(c);
  }
  for (const c of chosen) {
    items.push({ artifactId: c.id, genome: c.genome, arm: c.arm });
    taken.add(c.id);
  }
  await markServed(visitor, items);
  return {
    items: items.map((i) => ({
      id: i.artifactId,
      factory: LATENT_FACTORY,
      genome: i.genome,
      src: `/api/stream/img/${i.artifactId}`,
    })),
    pending: backlog + fresh.length,
  };
}
