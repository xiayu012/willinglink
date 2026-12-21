// 「交出判断，领下一批」：信息流唯一的接口。
// 推荐和生产分成两个模块，只通过公共池和判断记录相连（各自的 README.md）：
// - 先存判断；
// - 推荐（lib/stream/recommend）从公共池里挑下一批还给他；
// - 生产（lib/stream/produce）在响应发出去之后，按他刚留下的图往池子里加少量变体。
// want = 0 时只存判断（页面关闭时用 sendBeacon 发的最后一批）。

import { after, NextResponse } from "next/server";
import { produceFrom } from "@/lib/stream/produce";
import { backlogOf } from "@/lib/stream/queue";
import { producedToday, recordJudgments } from "@/lib/stream/recipe/store";
import type { Judgment } from "@/lib/stream/recipe/value";
import { recommend } from "@/lib/stream/recommend";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VISITOR = /^[a-z0-9-]{8,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** 一个人一天最多发多少张（防刷）。 */
const DAILY_CAP = 20_000;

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
    if (judgments.length > 0) {
      const kept = judgments
        .filter((j) => j.liked || j.saved || j.captured || j.shared)
        .map((j) => j.artifactId);
      after(() =>
        produceFrom(visitor, [...new Set(kept)]).catch((e) =>
          console.error("[stream/produce]", e)
        )
      );
    }
    if (want === 0) {
      return NextResponse.json({ items: [] });
    }
    if ((await producedToday(visitor)) > DAILY_CAP) {
      return NextResponse.json({ items: [] }, { status: 429 });
    }
    const fill = Math.max(0, Math.min(20, Number(body.fill ?? want)));
    const n = Number.isFinite(fill) ? fill : want;
    const [items, pending] = await Promise.all([
      recommend(visitor, n),
      backlogOf(visitor),
    ]);
    if (items.length === 0 && judgments.length === 0) {
      // 没有图可发，他也就没有判断可交：由这里叫一声，不然没人开始画。
      after(() =>
        produceFrom(visitor, []).catch((e) =>
          console.error("[stream/produce]", e)
        )
      );
    }
    return NextResponse.json({ items, pending });
  } catch (error) {
    console.error("[stream/next]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
