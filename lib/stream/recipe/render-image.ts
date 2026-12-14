import "server-only";

// 照提示词配方出图：走 Vercel AI 网关（和项目里其它 AI 调用同一个账户），
// 模型 FLUX 3 Image Klein，720×1280 竖图约 $0.009 一张（2026-12-14 网关价目表）。
// 每天最多出 dailyImageCap() 张，超了信息流自动退回程序画图。

import { createGateway } from "@ai-sdk/gateway";
import { experimental_generateImage as generateImage } from "ai";
import { type PromptGenome, promptText } from "./prompt";

const MODEL = "bfl/flux-3-image-klein";
const SIZE = "720x1280" as const;

const gateway = createGateway(
  process.env.AI_GATEWAY_API_KEY?.trim()
    ? { apiKey: process.env.AI_GATEWAY_API_KEY.trim() }
    : {}
);

/** 一天最多出多少张（默认 300 张，约 $2.7/天）。STREAM_DAILY_IMAGES 可改，0 = 关掉出图。 */
export function dailyImageCap(): number {
  const raw = process.env.STREAM_DAILY_IMAGES;
  const n = raw === undefined || raw === "" ? 300 : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 300;
}

export async function renderPrompt(
  genome: PromptGenome
): Promise<{ bytes: Uint8Array; mime: string }> {
  const { image } = await generateImage({
    model: gateway.imageModel(MODEL),
    prompt: promptText(genome),
    size: SIZE,
    seed: genome.seed,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(25_000),
  });
  return { bytes: image.uint8Array, mime: image.mediaType || "image/jpeg" };
}
