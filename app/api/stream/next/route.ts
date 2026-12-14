// 「交出判断，领下一批」：信息流唯一的接口。
// 浏览器把刚刷过的判断交上来，服务器先存下（记进料账），再用他的料账组合生产、
// 加上公共池里别人的判断造出的作品、加上随机对照，混成下一批还给他。
// want = 0 时只存判断不生产（页面关闭时用 sendBeacon 发的最后一批）。

import { randomUUID } from "node:crypto";
import { after, NextResponse } from "next/server";
import {
  isLatentGenome,
  LATENT_FACTORY,
  type LatentGenome,
} from "@/lib/stream/latent/genome";
import { splitPhrases } from "@/lib/stream/slots/phrases";
import { bookOf, valueOf } from "@/lib/stream/slots/ledger";
import { overlap } from "@/lib/stream/latent/genome";
import { scoreJudgments } from "@/lib/stream/recipe/value";
import { produceLatentBatch } from "@/lib/stream/latent/produce";
import { latentConfigured, latentDailyCap } from "@/lib/stream/latent/render";
import { backlogOf, enqueueBatch, pump, readyOwn } from "@/lib/stream/queue";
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
const DAILY_CAP = 3000;
/** 他自己的管线（排着的 + 出好没刷的）不到这个数就再排一批新单。 */
const PIPELINE_TARGET = 14;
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

  try {
    await recordJudgments(visitor, judgments);
    if (want === 0) {
      return NextResponse.json({ items: [] });
    }
    if ((await producedToday(visitor)) > DAILY_CAP) {
      return NextResponse.json({ items: [] }, { status: 429 });
    }
    // 自己的出图服务开着就用它（直接改出图过程）；否则网关出图；额度都用完了退回程序画图。
    if (
      latentConfigured() &&
      (await imagesToday(LATENT_FACTORY)).planned < latentDailyCap()
    ) {
      const fill = Math.max(0, Math.min(20, Number(body.fill ?? want) || 0));
      const result = await produceLatent(visitor, fill);
      // 响应发出去之后接着把队列往前推（不让刷的人等）。
      after(() => pump());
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
async function produceLatent(visitor: string, fill: number) {
  const [judged, pool, backlog, readyOwnCount] = await Promise.all([
    recentJudged<LatentGenome>(visitor, 2000),
    poolFor<LatentGenome>(visitor, LATENT_FACTORY, 500, true),
    backlogOf(visitor),
    readyOwn(visitor, LATENT_FACTORY),
  ]);
  // 他自己的管线（排着的 + 已出好没刷的）不到水位才排新单，别人轮询时不重复排。
  let planned: Planned<LatentGenome>[] = [];
  if (backlog + readyOwnCount < PIPELINE_TARGET) {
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
  const shelfRaw = await shelfFor<LatentGenome>(visitor, LATENT_FACTORY, 120);
  const likedScores = scoreJudgments(judged.filter((j) => isLatentGenome(j.genome)));
  const liked = judged
    .filter((j) => (likedScores.get(j.artifactId) ?? 0) > 0 && isLatentGenome(j.genome))
    .sort((a, b) => (likedScores.get(b.artifactId) ?? 0) - (likedScores.get(a.artifactId) ?? 0))
    .slice(0, 40)
    .map((j) => ({ g: j.genome as LatentGenome, s: likedScores.get(j.artifactId) ?? 0 }));
  const book = bookOf(
    judged
      .filter((j) => isLatentGenome(j.genome))
      .map((j) => ({ genome: j.genome as LatentGenome, score: likedScores.get(j.artifactId) ?? 0 }))
  );
  // 他留下的料出现在这张图描述里的越多越像（料账），再加上过程直接重合。
  const fit = (g: LatentGenome) =>
    liked.reduce((sum, l) => sum + l.s * overlap(l.g, g), 0) +
    g.text.reduce(
      (sum, t) => sum + t.w * splitPhrases(t.prompt).reduce((x, p) => x + Math.max(0, valueOf(book, p)), 0),
      0
    );
  const shelf = shelfRaw
    .map((s) => ({
      s,
      f: (isLatentGenome(s.genome) ? fit(s.genome) : 0) + (s.own && s.arm === "mine" ? 0.05 : 0) + Math.random() * 1e-3,
    }))
    .sort((a, b) => b.f - a.f)
    .map((x) => x.s);
  // 自己的孩子不能占满一批：他点过赞的图衍生出的孩子会一直排在前面，
  // 新料画的新作品就永远轮不到他（2026-12-14 老板：“刷到的还是跟之前一样”）。
  // 孩子最多占一半，另一半留给库存里最新的作品。
  const ownCap = Math.min(10, Math.max(2, fill));
  let own = 0;
  for (const s of shelf) {
    if (own >= ownCap) break;
    if (s.own && isLatentGenome(s.genome)) {
      items.push({
        artifactId: s.artifactId,
        genome: s.genome,
        arm: s.arm as "mine" | "control",
      });
      taken.add(s.artifactId);
      own++;
    }
  }
  // 库存一半给池子（和他留下的作品最像的），一半给架子上最新出好的作品：
  // 池子按“像不像他以前留下的”排，只走池子的话新料画的作品永远排不上来。
  let stock = 0;
  const addPool = (limit: number) => {
    for (const p of poolPicks) {
      if (stock >= limit) break;
      if (p.source === "pool" && !taken.has(p.artifactId)) {
        items.push({ artifactId: p.artifactId, genome: p.genome, arm: "pool" });
        taken.add(p.artifactId);
        stock++;
      }
    }
  };
  addPool(Math.ceil(fill / 2));
  // 架子上先拿不是他孩子的（新料画的对照作品、别人的），孩子已经在上面按上限发过了。
  const addShelf = (skipMine: boolean) => {
    for (const s of shelf) {
      if (stock >= fill) break;
      if (skipMine && s.own && s.arm === "mine") continue;
      if (!taken.has(s.artifactId) && isLatentGenome(s.genome)) {
        items.push({ artifactId: s.artifactId, genome: s.genome, arm: s.arm });
        taken.add(s.artifactId);
        stock++;
      }
    }
  };
  addShelf(true);
  addPool(fill);
  addShelf(false);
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
