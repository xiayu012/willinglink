// 一张作品的真图。第一次被请求时照配方出图并存下，之后直接从库里取，CDN 长缓存。
// 浏览器拿到一批作品后会立刻预加载这些地址，所以出图和用户刷前面几张是同时进行的。

import { LATENT_FACTORY } from "@/lib/stream/latent/genome";
import { lookLater } from "@/lib/stream/moderate/look";
import { hostedSize, hostedUrl } from "@/lib/stream/recipe/image-host";
import { promptFactory, referenceOf } from "@/lib/stream/recipe/prompt";
import { dailyImageCap, renderPrompt } from "@/lib/stream/recipe/render-image";
import {
  imagesToday,
  loadArtifact,
  loadImage,
  saveImage,
} from "@/lib/stream/recipe/store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function image(bytes: Uint8Array, mime: string) {
  return new Response(Buffer.from(bytes), {
    headers: {
      "content-type": mime,
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}

function unavailable(status: number) {
  return new Response(null, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!UUID.test(id)) {
    return unavailable(404);
  }
  try {
    // 在文件托管的直接指过去，不查数据库。
    if ((await hostedSize(id).catch(() => null)) !== null) {
      return new Response(null, {
        status: 308,
        headers: {
          location: hostedUrl(id) ?? "",
          "cache-control": "public, max-age=31536000, immutable",
        },
      });
    }
    const stored = await loadImage(id);
    if (stored) {
      return image(stored.bytes, stored.mime);
    }
    const artifact = await loadArtifact(id);
    // 自己的出图服务的作品由生产队列出图（lib/stream/queue.ts），这里只取已经出好的。
    if (artifact?.factory === LATENT_FACTORY) {
      return unavailable(404);
    }
    if (
      !artifact ||
      artifact.factory !== promptFactory.id ||
      !promptFactory.isGenome(artifact.genome)
    ) {
      return unavailable(404);
    }
    // 不再按需画图（老板 2026-12-22：FLUX 以后什么都不用它生成）。下面那段留着不走。
    if (process.env.STREAM_RENDER_ON_DEMAND !== "1") {
      return unavailable(404);
    }
    // 硬上限：超过当天额度（再留 20 张余量）就不再出图，免得超出免费档。
    const { rendered } = await imagesToday(promptFactory.id);
    if (rendered >= dailyImageCap() + 20) {
      return unavailable(503);
    }
    // 借用角色：拿角色第一次出现的那张图当参考。那张还没出过图就照文字画（人物词组相同）。
    const from = referenceOf(artifact.genome, id);
    const reference = from ? await loadImage(from) : null;
    let out: { bytes: Uint8Array; mime: string };
    try {
      out = await renderPrompt(artifact.genome, reference);
    } catch (error) {
      if (!reference) {
        throw error;
      }
      console.error("[stream/img] reference render failed", error);
      out = await renderPrompt(artifact.genome);
    }
    await saveImage(id, out.bytes, out.mime);
    lookLater(id, out.bytes);
    return image(out.bytes, out.mime);
  } catch (error) {
    console.error("[stream/img]", error);
    return unavailable(503);
  }
}
