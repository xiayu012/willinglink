// 生产工厂的统一接口。
//
// 核心思想（2026-12-14 与老板讨论定）：进化 = 变异 + 选择。
// - 每张作品有一份「基因」：就是工厂自己的原始输入，原样存下（无损）。
// - 用户刷 = 选择：留下的活，划走的死。
// - 系统只从一个人自己留下的基因繁殖下一代给他看，不评判谁的品味。
//
// 基因的结构由工厂自己决定，系统不强行统一。每个工厂只需提供三个动作：随机一份、变异、杂交。
// 「照基因生产」也是工厂的事，但可能在别处执行（程序画图在浏览器里画；以后 ComfyUI / 出图接口在后台工人里跑）。

export type Rng = () => number;

export interface Factory<G = unknown> {
  /** 存进库里的工厂标识，换工厂时系统其它部分不变。 */
  id: string;
  random(rng: Rng): G;
  /** strength 0..1：越大改动越多。 */
  mutate(genome: G, rng: Rng, strength: number): G;
  cross(a: G, b: G, rng: Rng): G;
  /**
   * 两份基因看起来差多远，0 = 一模一样，1 = 完全不同。
   * 用来保证不给同一个人反复看几乎一样的东西（人会腻，2026-12-14 老板实测第 30 张左右就腻了）。
   */
  distance(a: G, b: G): number;
}

/** 可复现的随机数（mulberry32），测试和机器人用固定种子。 */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng: Rng): number {
  const u = Math.max(rng(), 1e-9);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
