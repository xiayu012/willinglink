// 老板的 ComfyUI 工作流（Lonecats Illu v26.1）当一个工厂：一件作品的制作方法就是“这条工作流 + 一句提示词 + 一个种子 + 画面尺寸”。
// 工作流本身存在数据库（store.ts），这里只认制作方法。不拿任何成品图当来料（老板 2026-12-18：
// 用户说的话指向的是这张图背后的制作方法；工作流要的那张输入图只拿来定尺寸，交一张空白的）。

export const COMFY_FACTORY = "comfy-lonecat-v26";
export const COMFY_FLOW = "lonecat-illu-v26.1";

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

export function freshComfy(prompt: string, rng: () => number): ComfyGenome {
  return {
    flow: COMFY_FLOW,
    prompt: prompt.slice(0, 2000),
    seed: Math.floor(rng() * MAX_SEED),
    ...COMFY_SIZE,
  };
}
