// 「交出判断，领下一批」：信息流唯一的接口。
// 浏览器把刚刷过的判断交上来，服务器先存下，再从这个人自己留下的基因繁殖下一批还给他。
// want = 0 时只存判断不生产（页面关闭时用 sendBeacon 发的最后一批）。

import { NextResponse } from "next/server";
import {
  breedBatch,
  DEFAULT_BREED,
  type Judgment,
} from "@/lib/stream/evolve/breed";
import { proceduralFactory } from "@/lib/stream/evolve/procedural";
import {
  insertArtifacts,
  producedToday,
  recentJudged,
  recordJudgments,
} from "@/lib/stream/evolve/store";

export const dynamic = "force-dynamic";

const VISITOR = /^[a-z0-9-]{8,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** 一个浏览器一天最多生产这么多张（刷得再快也够用，防止被脚本刷爆）。 */
const DAILY_CAP = 3000;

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
    const judged = await recentJudged(visitor, 200);
    const children = breedBatch(
      proceduralFactory,
      judged as never,
      Math.random,
      {
        ...DEFAULT_BREED,
        batch: want,
      }
    );
    const items = await insertArtifacts(
      visitor,
      proceduralFactory.id,
      children
    );
    // 不把 arm 发给浏览器：进化组和对照组对用户必须分不出来。
    return NextResponse.json({
      items: items.map((i) => ({
        id: i.id,
        factory: proceduralFactory.id,
        genome: i.genome,
      })),
    });
  } catch (error) {
    console.error("[stream/next]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
