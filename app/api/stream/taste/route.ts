// 口味模型的体检：逐张预测他会不会留下，越来越准 = 越刷越趋近。只返回汇总数字。
import { NextResponse } from "next/server";
import { tasteRows } from "@/lib/stream/recipe/store";
import { scoreJudgments } from "@/lib/stream/recipe/value";
import { progressiveReport } from "@/lib/stream/taste/model";

export const dynamic = "force-dynamic";
const VISITOR = /^[a-z0-9-]{8,40}$/;

export async function GET(request: Request) {
  const visitor = new URL(request.url).searchParams.get("visitor") ?? "";
  if (!VISITOR.test(visitor)) {
    return NextResponse.json({ error: "bad visitor" }, { status: 400 });
  }
  try {
    const rows = await tasteRows(visitor);
    const scores = scoreJudgments(rows.map((r) => r.judgment));
    const samples = rows.map((r) => ({
      vec: r.vec,
      score: scores.get(r.judgment.artifactId) ?? 0,
    }));
    return NextResponse.json(progressiveReport(samples));
  } catch (error) {
    console.error("[stream/taste]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
