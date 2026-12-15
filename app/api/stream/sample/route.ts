// 做小样用：拿库里一两张已经画好的图当来料，加一句话，画一张新的，直接回图，不进公共池、不进信息流。
// 只有带对了 STREAM_ADMIN_TOKEN 才理。
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { IMAGE_HEIGHT, IMAGE_WIDTH, runpod } from "@/lib/stream/latent/render";
import { loadImage } from "@/lib/stream/recipe/store";

export const maxDuration = 120;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

export async function POST(request: Request) {
  const token = process.env.STREAM_ADMIN_TOKEN?.trim() ?? "";
  if (!same(request.headers.get("x-admin-token") ?? "", token)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as {
    refs?: unknown;
    prompt?: unknown;
    seed?: unknown;
  } | null;
  const ids = (Array.isArray(body?.refs) ? body.refs : [])
    .filter((r): r is string => typeof r === "string" && UUID.test(r))
    .slice(0, 2);
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const seed = Number(body?.seed);
  if (!prompt || !Number.isSafeInteger(seed) || seed < 0) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  try {
    const refs: string[] = [];
    for (const id of ids) {
      const image = await loadImage(id);
      if (!image) {
        return NextResponse.json({ error: "no image" }, { status: 404 });
      }
      refs.push(Buffer.from(image.bytes).toString("base64"));
    }
    const out = await runpod(
      {
        ...(refs.length > 0 ? { refs } : {}),
        noise: [{ seed, w: 1 }],
        text: [{ prompt: prompt.slice(0, 1200), w: 1 }],
        width: IMAGE_WIDTH,
        height: IMAGE_HEIGHT,
        steps: 4,
      },
      100_000
    );
    return NextResponse.json({ image: out.image ?? null, ms: out.ms ?? null });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
