// 找槽位用（离线脚本 scripts/stream-slots.ts 调）：几句文字交给出图服务的文本编码器，回它们的向量。
// 只有带对了 STREAM_ADMIN_TOKEN 才理。不画图。
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runpod } from "@/lib/stream/latent/render";

export const maxDuration = 60;

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

export async function POST(request: Request) {
  // 小模型的出图服务不再用（老板 2026-12-22）：这个后台工具也关掉
  if (process.env.STREAM_GPU_TOOLS !== "1") {
    return NextResponse.json({ error: "gone" }, { status: 410 });
  }
  const token = process.env.STREAM_ADMIN_TOKEN?.trim() ?? "";
  if (!same(request.headers.get("x-admin-token") ?? "", token)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as {
    texts?: unknown;
  } | null;
  const texts = Array.isArray(body?.texts)
    ? body.texts.filter((t): t is string => typeof t === "string").slice(0, 256)
    : [];
  if (texts.length === 0) {
    return NextResponse.json({ error: "no texts" }, { status: 400 });
  }
  try {
    const out = await runpod({ embed_texts: texts }, 50_000);
    return NextResponse.json({ vectors: out.vectors ?? null });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
