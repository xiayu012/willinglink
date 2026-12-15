// 信息流里的一张作品（浏览器端）。基因来自服务器，图在浏览器里照基因画出来。
// 以后接别的工厂（ComfyUI / 出图接口）时，服务器直接给图片地址，这里按 factory 分支即可。

import { randomGenome, seededRng } from "./recipe/factory";
import {
  isProceduralGenome,
  proceduralDataUrl,
  proceduralFactory,
} from "./recipe/procedural";

export type FeedItem = {
  id: string;
  factory: string;
  genome: unknown;
  /** 画好的图（data URL） */
  src: string;
  /** 本地兜底生成、服务器不知道的作品：判断不上报 */
  local?: boolean;
};

export function toFeedItem(raw: unknown): FeedItem | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string") {
    return null;
  }
  // 服务器给了图片地址（真图）就直接用。
  if (
    typeof r.src === "string" &&
    (r.src.startsWith("https://") || r.src.startsWith("/api/stream/img/"))
  ) {
    return {
      id: r.id,
      factory: String(r.factory ?? ""),
      genome: r.genome,
      src: r.src,
    };
  }
  if (!isProceduralGenome(r.genome)) {
    return null;
  }
  return {
    id: r.id,
    factory: String(r.factory ?? proceduralFactory.id),
    genome: r.genome,
    src: proceduralDataUrl(r.genome),
  };
}

/** 服务器暂时连不上时的兜底：本地随机画几张，保证能刷，但不记账。 */
export function localBatch(count: number): FeedItem[] {
  const rng = seededRng(Math.floor(Math.random() * 2 ** 31));
  return Array.from({ length: count }, (_, i) => {
    const genome = randomGenome(proceduralFactory, rng);
    return {
      id: `local-${Date.now()}-${i}`,
      factory: proceduralFactory.id,
      genome,
      src: proceduralDataUrl(genome),
      local: true,
    };
  });
}
