// 批量出图网页的估算：哪种卡、几台、多少张，要多久、多少钱；按目的自动挑。纯计算，网页和后台共用。
/** 一种显卡（或一组同档的卡）。价钱、速度是估计，跑过以后用实测的秒数替换。 */
export type Gpu = {
  key: string;
  name: string;
  /** RunPod 上的卡型 id，可以几种一起（哪种有空用哪种） */
  ids: string[];
  /** 按秒租，折成每小时多少美元 */
  hourly: number;
  /** 热机以后画一张几秒（估计值） */
  seconds: number;
  /** 价钱和速度里哪个是估的 */
  estimated: boolean;
};

// 4090 的价钱和 52 秒是老板账户里实测、查过的（2026-12-23）；24G 普通卡的速度还没测过。
export const GPUS: Gpu[] = [
  {
    key: "4090",
    name: "RTX 4090（24G）",
    ids: ["NVIDIA GeForce RTX 4090"],
    hourly: 1.34,
    seconds: 52,
    estimated: false,
  },
  {
    key: "24g",
    name: "24G 普通卡（3090 / A5000）",
    ids: ["NVIDIA GeForce RTX 3090", "NVIDIA RTX A5000"],
    hourly: 0.75,
    seconds: 95,
    estimated: true,
  },
];
/** 一台从关机到能画（铺模型、装进显卡）大约花多少钱 */
export const COLD_START_USD = 0.08;
export const COLD_START_SECONDS = 120;
export const MAX_WORKERS = 5;

/** 估一估：n 张、哪种卡、几台，要多久、多少钱。每天有张数上限（cap），超出的第二天接着画。 */
export function estimate(n: number, gpu: Gpu, workers: number, cap: number) {
  const each = (gpu.hourly / 3600) * gpu.seconds;
  const total = n * each + workers * COLD_START_USD;
  const perDay = Math.max(1, cap);
  const days = Math.max(1, Math.ceil(n / perDay));
  const firstDay = Math.min(n, perDay);
  const hours =
    (COLD_START_SECONDS +
      // 开几台，批量最多用台数减一（留一台给场记板），只有一台时就用这一台
      Math.ceil(firstDay / Math.max(1, workers - 1)) * gpu.seconds) /
    3600;
  return {
    each: Math.round(each * 1000) / 1000,
    total: Math.round(total * 100) / 100,
    hours: Math.round(hours * 10) / 10,
    days,
  };
}

export type Goal = "auto" | "cheap" | "fast";

/**
 * 按目的挑卡和台数（只是算，不替他拍板，页面上能改）：
 * - 最省钱：每张最便宜的卡，一台慢慢画（开机钱只花一次）
 * - 最快：最快的卡，张数多就多开几台（最多 MAX_WORKERS）
 * - 自动：少量（≤ 30 张）用实测过的 4090 一台，开机钱占大头、别折腾；多了用每张最便宜的卡，
 *   台数开到大约 6 小时内画完
 */
export function choose(goal: Goal, n: number, gpus: Gpu[]) {
  const perImage = (g: Gpu) => (g.hourly / 3600) * g.seconds;
  const cheapest = [...gpus].sort((a, b) => perImage(a) - perImage(b))[0];
  const fastest = [...gpus].sort((a, b) => a.seconds - b.seconds)[0];
  const clamp = (w: number) => Math.min(MAX_WORKERS, Math.max(1, Math.ceil(w)));
  if (goal === "cheap") {
    return { gpu: cheapest.key, workers: 1 };
  }
  if (goal === "fast") {
    return { gpu: fastest.key, workers: clamp(n / 50) };
  }
  if (n <= 30) {
    return {
      gpu: gpus.find((g) => !g.estimated)?.key ?? fastest.key,
      workers: 1,
    };
  }
  return {
    gpu: cheapest.key,
    workers: clamp((n * cheapest.seconds) / (6 * 3600)),
  };
}
