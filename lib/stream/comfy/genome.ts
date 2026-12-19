// 老板的 ComfyUI 工作流（Lonecats Illu v26.1）当一个工厂：一件作品的制作方法就是“这条工作流 + 一句提示词 + 一个种子 + 画面尺寸”。
// 工作流本身存在数据库（store.ts），这里只认制作方法。不拿任何成品图当来料（老板 2026-12-18：
// 用户说的话指向的是这张图背后的制作方法；工作流要的那张输入图只拿来定尺寸，交一张空白的）。

import type { Style } from "../record/format";

export const COMFY_FACTORY = "comfy-lonecat-v26";
/**
 * 同一条工作流存两份（stream.comfy_workflow），差别只在拿哪个底层模型打底：
 * photo 全程用写实的；anime 是老板原来那份，动画的打底、写实的收尾，一个字没动。
 * 没说画法就走 photo，嘴上明说了动画才走 anime（老板 2026-12-18）。
 */
export const COMFY_FLOWS: Record<Style, string> = {
  photo: "lonecat-illu-v26.1-photo",
  anime: "lonecat-illu-v26.1",
};

export type ComfyGenome = {
  flow: string;
  prompt: string;
  seed: number;
  width: number;
  height: number;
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
