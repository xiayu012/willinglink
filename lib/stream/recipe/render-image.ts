import "server-only";

// 照提示词配方出图：走 Vercel AI 网关（和项目里其它 AI 调用同一个账户），
// 模型 FLUX 3 Image Klein，720×1280 竖图约 $0.009 一张（2026-12-14 网关价目表）。
// 每天最多出 dailyImageCap() 张，超了信息流自动退回程序画图。

import { createGateway } from "@ai-sdk/gateway";
import { experimental_generateImage as generateImage } from "ai";
import sharp from "sharp";
import { type PromptGenome, promptText } from "./prompt";

const MODEL = "bfl/flux-3-image-klein";
const SIZE = "720x1280" as const;

// 项目装的网关客户端还是旧版协议（/v1/ai、图片规格 2），新模型要求 /v4/ai、规格 4，
// 否则报 "requires AI SDK 6 or later"。请求体和回包（base64 字符串数组）两版一样，
// 所以只在发出去前改地址和那一个头；鉴权（API key / Vercel OIDC）仍由客户端自己处理。
// 旧客户端也不会发参考图：参考图先放在 providerOptions.willinglink.files 里带过来，
// 这里挪到新协议的 files 字段（[{ type: "file", mediaType, data: base64 }]）。
const v4Fetch: typeof fetch = (input, init) => {
  const url = String(input instanceof Request ? input.url : input).replace(
    "/v1/ai/image-model",
    "/v4/ai/image-model"
  );
  const headers = new Headers(init?.headers);
  headers.set("ai-image-model-specification-version", "4");
  let body = init?.body;
  if (typeof body === "string") {
    const json = JSON.parse(body) as {
      providerOptions?: Record<string, { files?: unknown } | undefined>;
      files?: unknown;
    };
    const files = json.providerOptions?.willinglink?.files;
    if (files) {
      json.files = files;
      delete json.providerOptions?.willinglink;
      if (json.providerOptions && Object.keys(json.providerOptions).length === 0) {
        delete json.providerOptions;
      }
      body = JSON.stringify(json);
    }
  }
  return fetch(url, { ...init, headers, body });
};

const gateway = createGateway({
  ...(process.env.AI_GATEWAY_API_KEY?.trim()
    ? { apiKey: process.env.AI_GATEWAY_API_KEY.trim() }
    : {}),
  fetch: v4Fetch,
});

/** 一天最多出多少张（默认 300 张，约 $2.7/天）。STREAM_DAILY_IMAGES 可改，0 = 关掉出图。 */
export function dailyImageCap(): number {
  const raw = process.env.STREAM_DAILY_IMAGES;
  const n = raw === undefined || raw === "" ? 300 : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 300;
}

/**
 * 出一张图。reference = 角色第一次出现的那张图：附上它，模型画的就是同一个人物。
 */
export async function renderPrompt(
  genome: PromptGenome,
  reference?: { bytes: Uint8Array; mime: string } | null
): Promise<{ bytes: Uint8Array; mime: string }> {
  // 整张原图当参考，模型会照着原图的构图、背景只做小改（实测 12-14 两次都是原图换个衣服颜色）。
  // 只给它人物所在的上半截中间（脸和头发），缩小，背景和构图就没东西可抄了。
  const face = reference
    ? await sharp(reference.bytes)
        .extract({ left: 108, top: 64, width: 504, height: 640 })
        .resize({ width: 384 })
        .webp({ quality: 85 })
        .toBuffer()
    : null;
  const { image } = await generateImage({
    model: gateway.imageModel(MODEL),
    prompt: promptText(genome, Boolean(reference)),
    size: SIZE,
    seed: genome.seed,
    ...(reference
      ? {
          providerOptions: {
            willinglink: {
              files: [
                {
                  type: "file",
                  mediaType: "image/webp",
                  data: Buffer.from(face as Buffer).toString("base64"),
                },
              ],
            },
          },
        }
      : {}),
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(25_000),
  });
  // 模型回的 JPEG 一张 500–700KB，手机刷着太重、存库也太占地方。
  // 转成 WebP（质量 72）一般 60–120KB，画质肉眼看不出差别。
  const webp = await sharp(image.uint8Array)
    .resize({ width: 720, height: 1280, fit: "cover" })
    .webp({ quality: 72 })
    .toBuffer();
  return { bytes: new Uint8Array(webp), mime: "image/webp" };
}
