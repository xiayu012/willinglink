import "server-only";

// 老板的工作流的生产入口，登记在 ../record/workflows.ts。
// 交给 RunPod Serverless 上的 ComfyUI（workers/stream-comfy），有活才开机、画完就关（老板 2026-12-18：
// 不提前叫醒，也不画完多留，让用户多等一会儿）。画好了 RunPod 回调 /api/stream/done。
import sharp from "sharp";
import { type Made, type Maker, SubmitError } from "../record/format";
import { fetchDraft } from "../recipe/image-host";
import { DRAFT_FILE, fillWorkflow } from "./fill";
import { type ComfyGenome, isComfyGenome } from "./genome";
import { loadComfyWorkflow } from "./store";
import { gpuSetting } from "../produce/gpu-setting";

const endpoint = () => process.env.RUNPOD_COMFY_ENDPOINT_ID?.trim() ?? "";
// 只在本机测试时换成假的出图服务；线上不设，就是 RunPod
const RUN_BASE = () =>
  process.env.RUNPOD_RUN_BASE?.trim() || "https://api.runpod.ai";
// 原来那把 RunPod 密钥只开了小模型那个服务的权限；这个服务用自己的一把（没有就退回原来那把）。
const key = () =>
  (process.env.RUNPOD_COMFY_API_KEY || process.env.RUNPOD_API_KEY)?.trim() ??
  "";

/** 每天最多花多少美元（老板 2026-12-18 定 3 美元），超了就排着不开机。 */
function dailyUsd() {
  const n = Number(process.env.STREAM_COMFY_DAILY_USD ?? 3);
  return Number.isFinite(n) && n >= 0 ? n : 3;
}
/** 一张大约多少钱：24GB 显卡、开机加画图约 4 分钟。实测以后改成真数。 */
function imageUsd() {
  const n = Number(process.env.STREAM_COMFY_IMAGE_USD ?? 0.06);
  return Number.isFinite(n) && n > 0 ? n : 0.06;
}

/** 定尺寸用的空白图：工作流只拿它的长宽，不看内容。 */
async function blank(width: number, height: number) {
  return (
    await sharp({
      create: {
        width,
        height,
        channels: 3,
        background: { r: 128, g: 128, b: 128 },
      },
    })
      .png()
      .toBuffer()
  ).toString("base64");
}

async function submit(genomes: unknown[], webhook: string): Promise<string> {
  const [genome] = genomes as ComfyGenome[];
  const stored = await loadComfyWorkflow(genome.flow);
  if (!stored) {
    throw new Error(`workflow ${genome.flow} is not stored`);
  }
  const name = `size-${genome.width}x${genome.height}.png`;
  // 上一张的底稿还在就从它接着画；不在就照清单从头画
  const draft =
    genome.base && stored.recipe.draft
      ? await fetchDraft(genome.base.work)
      : null;
  const draftName = "draft-in.webp";
  const workflow = fillWorkflow(
    stored.api,
    stored.recipe,
    genome,
    name,
    draft ? draftName : undefined
  );
  const response = await fetch(`${RUN_BASE()}/v2/${endpoint()}/run`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key()}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      input: {
        workflow,
        images: [
          { name, image: await blank(genome.width, genome.height) },
          ...(draft
            ? [
                {
                  name: draftName,
                  image: Buffer.from(draft.bytes).toString("base64"),
                },
              ]
            : []),
        ],
      },
      webhook,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await response.json().catch(() => null)) as {
    id?: string;
  } | null;
  if (!response.ok || !data?.id) {
    throw new SubmitError(response.status);
  }
  return data.id;
}

type Sent = { filename?: string; type?: string; data?: string };

function decoded(sent: Sent | undefined) {
  if (!sent?.data) {
    return null;
  }
  const bytes = new Uint8Array(Buffer.from(sent.data, "base64"));
  const png = bytes[0] === 0x89 && bytes[1] === 0x50;
  return { bytes, mime: png ? "image/png" : "image/webp" };
}

/** worker-comfyui 回的是所有存图节点的图：名字认得出的是底稿，剩下最大的那张是最后精修放大的。 */
function collect(output: unknown): (Made | null)[] {
  const images = (output as { images?: Sent[] })?.images;
  const all = (Array.isArray(images) ? images : []).filter(
    (i) => i.type === "base64" && typeof i.data === "string"
  );
  const isDraft = (i: Sent) => i.filename?.includes(DRAFT_FILE) ?? false;
  const best = decoded(
    all
      .filter((i) => !isDraft(i))
      .sort((a, b) => (b.data?.length ?? 0) - (a.data?.length ?? 0))[0]
  );
  const draft = decoded(all.find(isDraft));
  return [best && { ...best, ...(draft ? { draft } : {}) }];
}

export const comfyMaker: Maker = {
  ready: () => Boolean(endpoint() && key()),
  dailyCap: () => Math.floor(dailyUsd() / imageUsd()),
  // 同时派几单 = 批量出图网页上选的台数（默认一台）。没活就全关。
  inflight: async () => (await gpuSetting()).workers,
  gpu: async () => (await gpuSetting()).gpu,
  batch: () => 1,
  // 分到一台没铺过模型的新机器，要先下几十 GB；RunPod 那边开机最多等 20 分钟、跑最多 15 分钟。
  // 6 分钟就当丢了重投，会让同一张图在 RunPod 上排两份、花两份钱。
  lostSeconds: () => 40 * 60,
  accepts: isComfyGenome,
  submit,
  collect,
};
