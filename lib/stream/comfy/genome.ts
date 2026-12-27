// 老板的 ComfyUI 工作流（Lonecats Illu）当一个工厂：一件作品的制作方法就是“这条工作流 + 一句提示词 + 一个种子 + 画面尺寸”。
// 工作流本身存在数据库（store.ts），这里只认制作方法。工作流要的那张输入图只拿来定尺寸，交一张空白的。
// 接着改一张时，从它放大前的底稿接着画（base），不再从头重画（jimmy 2026-12-26 放开了“不拿成品图当来料”）。
// 清单照旧记全：底稿没了，照样能从原图一步步重做出来。

import { SPOT_HOW, type Spot, type Style } from "../record/format";

export const COMFY_FACTORY = "comfy-lonecat-v26";
/**
 * 同一条工作流存两份（stream.comfy_workflow），也是盖在每张图上的章：写实或动漫（jimmy 2026-12-26）。
 * 第一次画时由听话的模型按他的话挑（批量导入由 ../produce/import.ts 挑），以后改图只看章，不再猜；嘴上明说要换画法才换。
 * photo：Z-Image Turbo 先照整句话打底稿（谁在做什么、怎么摆），老板的工作流再照底稿重画、精修。
 * anime：不打底稿，他工作流的画图模型自己画，读字的换成 T5Gemma 加转接器，听得懂整句话（jimmy 2026-12-26 22:03）。
 * 旧作品照自己盖的章重做：v26.1 是没有底稿的那一版。中间的 v26.2（FireRed、Klein）已删（jimmy 2026-12-27）。
 */
export const COMFY_FLOWS: Record<Style, string> = {
  photo: "lonecat-illu-v26.3-photo",
  anime: "lonecat-illu-v26.3",
};

/** 哪一版的章都看得出是写实还是动漫 */
export const styleOf = (flow: string): Style =>
  flow.endsWith("-photo") ? "photo" : "anime";

export type ComfyGenome = {
  flow: string;
  prompt: string;
  seed: number;
  width: number;
  height: number;
  /** 反向提示词（批量导入的才有）。接在工作流自己的反向词后面，不替换 */
  negative?: string;
  /** true：用这条的反向词换掉工作流自带的，不接在后面（批量导入时按批选） */
  replaceNegative?: boolean;
  /** 拧过的旋钮（只记不是 0 的）。只动最后的后期，同一个种子画出来的底子不变 */
  dials?: Partial<Record<Dial, number>>;
  /** 画好底子以后，只重画的几小块，照先后 */
  spots?: Spot[];
  /** 从哪件作品的底稿接着画，那份底稿里已经做完了清单上的前几步 */
  base?: { work: string; done: number };
};

/** 每个旋钮拧的是哪些节点，写在跟工作流一起存的说明里（fill.ts 的 Recipe.dials） */
export const DIALS = [
  "brightness",
  "contrast",
  "color",
  "warmth",
  "glow",
  "haze",
  "blur",
  "sharpness",
] as const;
export type Dial = (typeof DIALS)[number];
export const MAX_DIAL = 3;
/** 同一张图能接连改几小块。平常从上一张的底稿接着改；底稿没了才从原图把记着的几步重做一遍 */
export const MAX_SPOTS = 12;

/** 把听来的档位并进原来的，不认得的名字丢掉，回到 0 的不记。 */
export function turnDials(
  now: ComfyGenome["dials"],
  to: Record<string, number>
): ComfyGenome["dials"] {
  const next: Partial<Record<Dial, number>> = {};
  for (const dial of DIALS) {
    const level = Math.round(Number(to[dial] ?? now?.[dial] ?? 0)) || 0;
    if (level !== 0) {
      next[dial] = Math.max(-MAX_DIAL, Math.min(MAX_DIAL, level));
    }
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

export function isSpot(value: unknown): value is Spot {
  const s = value as Spot | null;
  return (
    typeof s === "object" &&
    s !== null &&
    [s.find, s.draw].every(
      (t) => typeof t === "string" && t.length > 0 && t.length <= 400
    ) &&
    (s.ask === undefined ||
      (typeof s.ask === "string" && s.ask.length > 0 && s.ask.length <= 400)) &&
    (s.scene === undefined ||
      (typeof s.scene === "string" &&
        s.scene.length > 0 &&
        s.scene.length <= 600)) &&
    SPOT_HOW.includes(s.how) &&
    Array.isArray(s.box) &&
    s.box.length === 4 &&
    s.box.every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
    s.box[2] > s.box[0] &&
    s.box[3] > s.box[1] &&
    (s.look === undefined || isSpot(s.look))
  );
}

const areDials = (value: unknown) =>
  typeof value === "object" &&
  value !== null &&
  Object.entries(value).every(
    ([name, level]) =>
      (DIALS as readonly string[]).includes(name) &&
      Number.isInteger(level) &&
      Math.abs(level as number) <= MAX_DIAL
  );

const isBase = (value: unknown) => {
  const b = value as ComfyGenome["base"] | null;
  return (
    typeof b === "object" &&
    b !== null &&
    typeof b.work === "string" &&
    b.work.length > 0 &&
    Number.isInteger(b.done) &&
    b.done >= 0
  );
};

const MAX_SEED = 2 ** 31;
/** 竖图，SDXL 系的常用尺寸 */
export const COMFY_SIZE = { width: 832, height: 1216 };

export function isComfyGenome(value: unknown): value is ComfyGenome {
  const g = value as ComfyGenome | null;
  return (
    typeof g === "object" &&
    g !== null &&
    typeof g.flow === "string" &&
    g.flow.length > 0 &&
    typeof g.prompt === "string" &&
    g.prompt.length > 0 &&
    g.prompt.length <= 2000 &&
    Number.isInteger(g.seed) &&
    g.seed >= 0 &&
    g.seed < MAX_SEED &&
    (g.dials === undefined || areDials(g.dials)) &&
    (g.spots === undefined ||
      (Array.isArray(g.spots) &&
        g.spots.length <= MAX_SPOTS &&
        g.spots.every(isSpot))) &&
    (g.base === undefined || isBase(g.base)) &&
    [g.width, g.height].every(
      (n) => Number.isInteger(n) && n >= 256 && n <= 2048 && n % 8 === 0
    )
  );
}

export const comfySeed = (rng: () => number) => Math.floor(rng() * MAX_SEED);

export function freshComfy(
  prompt: string,
  rng: () => number,
  style: Style | null = null
): ComfyGenome {
  return {
    flow: COMFY_FLOWS[style ?? "photo"],
    prompt: prompt.slice(0, 2000),
    seed: comfySeed(rng),
    ...COMFY_SIZE,
  };
}
