import "server-only";

// 调自己的出图服务（RunPod Serverless，workers/stream-gpu）。按秒计费，没请求时不收钱。
// 需要两个环境变量：RUNPOD_ENDPOINT_ID、RUNPOD_API_KEY。缺一个就当没开，信息流继续用网关出图。

import { loadImage } from "../recipe/store";
import { type Maker, SubmitError } from "../record/format";
import { canUseSpicy, spicyConfigured, submitSpicy } from "./spicy";
import { isLatentGenome, type LatentGenome } from "./genome";

/** 一张作品交给机器的来料。用了来料图的，把图取出来一起交；图不在了就报错，不能悄悄画成别的。 */
async function material(genome: LatentGenome) {
  if (!genome.refs) {
    return { noise: genome.noise, text: genome.text };
  }
  const refs = await Promise.all(
    genome.refs.map(async (id) => {
      const image = await loadImage(id);
      if (!image) {
        throw new Error(`reference image missing: ${id}`);
      }
      return Buffer.from(image.bytes).toString("base64");
    })
  );
  return { refs, noise: genome.noise, text: [{ prompt: genome.ask, w: 1 }] };
}

export function latentConfigured(): boolean {
  return Boolean(
    process.env.RUNPOD_ENDPOINT_ID?.trim() && process.env.RUNPOD_API_KEY?.trim()
  );
}

/** 自己的服务一天最多出多少张（一张不到 0.1 美分）。STREAM_DAILY_GPU_IMAGES 可改，0 = 关掉。 */
export function latentDailyCap(): number {
  const raw = process.env.STREAM_DAILY_GPU_IMAGES;
  const n = raw === undefined || raw === "" ? 2000 : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 2000;
}

type Output = {
  image?: string;
  images?: string[];
  vectors?: number[][];
  /** 每张真正用上了几张来料图 */
  refs?: number[];
  /** 显卡上花的毫秒 */
  ms?: number;
  provider?: "spicy";
  mime?: string;
};

// 出图尺寸。2026-12-14 老板同意省钱：720×1280 → 576×1024，手机上几乎看不出差别，
// 像素少 36%，GPU 时间跟着少。噪声的形状随尺寸变，所以全站统一一个尺寸，
// 一条线上的上一代和下一代才是同一片噪声长出来的。
export const IMAGE_WIDTH = 576;
export const IMAGE_HEIGHT = 1024;

export async function runpod(
  input: unknown,
  timeoutMs: number
): Promise<Output> {
  const endpoint = process.env.RUNPOD_ENDPOINT_ID?.trim();
  const key = process.env.RUNPOD_API_KEY?.trim();
  if (!endpoint || !key) {
    throw new Error("runpod not configured");
  }
  const response = await fetch(
    `https://api.runpod.ai/v2/${endpoint}/runsync?wait=${timeoutMs}`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ input }),
      signal: AbortSignal.timeout(timeoutMs + 3000),
    }
  );
  type Job = {
    id?: string;
    status?: string;
    output?: Output;
    error?: string;
  } | null;
  let data = (await response.json().catch(() => null)) as Job;
  // 冷启动时 runsync 先回「还在排队 / 在跑」，在剩下的时间里接着问。
  const deadline = Date.now() + timeoutMs;
  while (
    response.ok &&
    data?.id &&
    (data.status === "IN_QUEUE" || data.status === "IN_PROGRESS") &&
    Date.now() < deadline
  ) {
    await new Promise((r) => setTimeout(r, 1500));
    const poll = await fetch(
      `https://api.runpod.ai/v2/${endpoint}/status/${data.id}`,
      { headers: { authorization: `Bearer ${key}` } }
    );
    data = (await poll.json().catch(() => null)) as Job;
  }
  if (!response.ok || data?.status !== "COMPLETED" || !data.output) {
    throw new Error(
      `runpod ${response.status} ${data?.status ?? ""} ${data?.error ?? ""}`.trim()
    );
  }
  return data.output;
}

/** 一张图交给出图服务的输入。 */
export async function latentInput(genome: LatentGenome) {
  return {
    ...(await material(genome)),
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
    steps: 4,
  };
}

/**
 * 几张一起交：同一台机器一次连着画，摊掉每次投递、排队、开机的固定开销
 * （老板 2026-12-14 同意的省钱第 2 条）。出图服务回 {images: [...]}，顺序同输入。
 */
export async function batchInput(genomes: LatentGenome[]) {
  return {
    batch: await Promise.all(genomes.map(material)),
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
    steps: 4,
  };
}

/**
 * 异步投递：交给 RunPod 自己的队列就走，不等它画。画好了 RunPod 回调 webhook。
 * RunPod 按自己队列的长短开机、加机器、关机。返回它那边的任务号。
 */
export async function submitLatent(
  genomes: LatentGenome[],
  webhook: string
): Promise<string> {
  const endpoint = process.env.RUNPOD_ENDPOINT_ID?.trim();
  const key = process.env.RUNPOD_API_KEY?.trim();
  if (!endpoint || !key) {
    throw new Error("runpod not configured");
  }
  const input = await (genomes.length === 1
    ? latentInput(genomes[0])
    : batchInput(genomes));
  const response = await fetch(`https://api.runpod.ai/v2/${endpoint}/run`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ input, webhook }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await response.json().catch(() => null)) as {
    id?: string;
  } | null;
  if (!response.ok || !data?.id) {
    throw new SubmitError(response.status);
  }
  return data.id;
}

/** 画好的结果（webhook 收到的 output）拆成图；几张一起画的按顺序拆，第 i 张给第 i 单。 */
export function imagesFromOutput(
  output: unknown,
  count: number
): ({ bytes: Uint8Array; mime: string; refs: number } | null)[] {
  const o = output as Output | null;
  const list = Array.isArray(o?.images)
    ? o.images
    : typeof o?.image === "string"
      ? [o.image]
      : [];
  return Array.from({ length: count }, (_, i) => {
    const image = list[i];
    return typeof image === "string" && image.length > 0
      ? {
          bytes: new Uint8Array(Buffer.from(image, "base64")),
          mime: o?.mime ?? "image/webp",
          refs: o?.refs?.[i] ?? 0,
        }
      : null;
  });
}

/** 同时投出去（在 RunPod 那边排队或在画）的单子上限：够它把机器开满，又不至于把旧方向的单子堆在它那边。 */
function inflightLimit(): number {
  const n = Number(process.env.STREAM_INFLIGHT ?? 20);
  return Number.isFinite(n) && n > 0 ? n : 20;
}

/** 一次投递里放几张（出图服务一次连着画）。 */
function batchSize(): number {
  const n = Number(process.env.STREAM_BATCH ?? 1);
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n : 1;
}

/** 图片工厂的生产入口，登记在 ../record/workflows.ts。 */
export const latentMaker: Maker = {
  ready: () => latentConfigured() || spicyConfigured(),
  dailyCap: latentDailyCap,
  inflight: inflightLimit,
  // SpicyAPI's selected image models return one image per task.
  batch: () => (spicyConfigured() ? 1 : batchSize()),
  accepts: (genome) =>
    isLatentGenome(genome) &&
    ((spicyConfigured() && canUseSpicy(genome)) || latentConfigured()),
  // 两条路（老板 2026-12-17）：平时走 SpicyAPI；它说没钱了（402），就走自己的 RunPod，不让图排着没人画。
  submit: async (genomes, webhook, context) => {
    if (genomes.length === 1 && canUseSpicy(genomes[0] as LatentGenome)) {
      try {
        return await submitSpicy(
          genomes[0] as LatentGenome,
          webhook,
          context
        );
      } catch (error) {
        if (
          !(error instanceof SubmitError) ||
          error.status !== 402 ||
          !latentConfigured()
        ) {
          throw error;
        }
      }
    }
    return submitLatent(genomes as LatentGenome[], webhook);
  },
  collect: (output, genomes) => {
    const spicy = (output as Output | null)?.provider === "spicy";
    const images = imagesFromOutput(output, genomes.length);
    return images.map((image, i) =>
      image && (spicy || image.refs === ((genomes[i] as LatentGenome).refs?.length ?? 0))
        ? image
        : null
    );
  },
};
