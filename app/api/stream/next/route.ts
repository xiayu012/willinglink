// 「交出判断，领下一批」：信息流唯一的接口。
// 浏览器把刚刷过的判断交上来，服务器先存下（记进料账），再用他的料账组合生产、
// 加上公共池里别人的判断造出的作品、加上随机对照，混成下一批还给他。
// want = 0 时只存判断不生产（页面关闭时用 sendBeacon 发的最后一批）。

import { NextResponse } from "next/server";
import { isLatentGenome, LATENT_FACTORY, type LatentGenome } from "@/lib/stream/latent/genome";
import { produceLatentBatch } from "@/lib/stream/latent/produce";
import { latentConfigured, latentDailyCap } from "@/lib/stream/latent/render";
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
  poolFor,
  producedToday,
  readyFor,
  recentJudged,
  recordJudgments,
  saveBatch,
} from "@/lib/stream/recipe/store";
import type { Judgment } from "@/lib/stream/recipe/value";

export const dynamic = "force-dynamic";

const VISITOR = /^[a-z0-9-]{8,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** 一个浏览器一天最多生产这么多张（刷得再快也够用，防止被脚本刷爆）。 */
const DAILY_CAP = 3000;
/** 刚进网站时先放一批现成的图（GPU 冷启动约 40 秒，8 张不够刷——老板 12-14 实测第 9 张就黑了）。 */
const READY_ON_OPEN = 24;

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
      return NextResponse.json({
        items: await produceLatent(visitor, want, judgments.length === 0),
      });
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

/** 出图过程工厂：只用算法在他留下的作品之间混合、挪步。 */
async function produceLatent(visitor: string, want: number, opening: boolean) {
  const [judged, pool, ready] = await Promise.all([
    recentJudged<LatentGenome>(visitor, 2000),
    poolFor<LatentGenome>(visitor, LATENT_FACTORY, 500),
    // 刚进网站（还没交过判断）：先放几张已经出好图的，GPU 冷启动那几十秒里也有东西刷。
    opening ? readyFor<LatentGenome>(visitor, LATENT_FACTORY, READY_ON_OPEN) : [],
  ]);
  const opener: Planned<LatentGenome>[] = ready
    .filter((r) => isLatentGenome(r.genome))
    .map(
      (r) =>
        ({
          source: "pool",
          artifactId: r.artifactId,
          genome: r.genome,
          // 别人留下过的算池子；没人留下的只是现成的随机图，记作对照。
          arm: r.maker ? "pool" : "control",
          maker: r.maker ?? "",
        }) as Planned<LatentGenome>
    );
  const readyIds = new Set(opener.map((o) => (o.source === "pool" ? o.artifactId : "")));
  const planned = [
    ...opener,
    ...produceLatentBatch(
      judged.filter((j) => isLatentGenome(j.genome)),
      pool.filter((p) => isLatentGenome(p.genome) && !readyIds.has(p.artifactId)),
      Math.random,
      { ...DEFAULT_PRODUCE, batch: want }
    ),
  ];
  const saved = await saveBatch(visitor, LATENT_FACTORY, planned);
  return saved.map((i) => ({
    id: i.id,
    factory: LATENT_FACTORY,
    genome: i.genome,
    src: `/api/stream/img/${i.id}`,
  }));
}
