// 做小样用：拿库里一两张已经画好的图当来料，加一句话，画一张新的，直接回图，不进公共池、不进信息流。
// 只有带对了 STREAM_ADMIN_TOKEN 才理。
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isLatentGenome, mainPrompt } from "@/lib/stream/latent/genome";
import { IMAGE_HEIGHT, IMAGE_WIDTH, runpod } from "@/lib/stream/latent/render";
import { direct } from "@/lib/stream/produce/direct";
import { loadArtifact, loadImage } from "@/lib/stream/recipe/store";

export const maxDuration = 120;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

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
    refs?: unknown;
    prompt?: unknown;
    seed?: unknown;
    /** 试场记板：给一句随口说的话，由模型变成出图的话 */
    words?: unknown;
  } | null;
  const ids = (Array.isArray(body?.refs) ? body.refs : [])
    .filter((r): r is string => typeof r === "string" && UUID.test(r))
    .slice(0, 2);
  let prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const words = typeof body?.words === "string" ? body.words.trim() : "";
  let about: string | undefined;
  if (words && ids[0]) {
    try {
      const source = await loadArtifact(ids[0]);
      const d = await direct(
        words,
        source && isLatentGenome(source.genome)
          ? { description: mainPrompt(source.genome) }
          : null
      );
      if (d.kind === "declined") {
        return NextResponse.json({ about: d.kind, say: d.say });
      }
      about = d.kind;
      prompt = d.prompt;
      // 场记板改图是改那张图自己的描述重新画，不拿成品图当来料。
      ids.length = 0;
    } catch (error) {
      return NextResponse.json({ error: String(error) }, { status: 502 });
    }
  }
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
    return NextResponse.json({
      image: out.image ?? null,
      ms: out.ms ?? null,
      about,
      prompt,
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
