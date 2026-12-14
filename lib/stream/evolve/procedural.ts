// 程序画图工厂：免费、即时，用来先把「刷就是生产」整条闭环跑通。
// 基因是一组画法参数；同一份基因在浏览器和服务器里画出的图完全一样（纯函数 + 固定种子）。
// 以后接 ComfyUI / 出图接口时另写一个工厂，这个文件不用改。

import { type Factory, gaussian, type Rng, seededRng } from "./factory";

export const SHAPES = [
  "circle",
  "square",
  "triangle",
  "line",
  "ring",
  "star",
] as const;
export type Shape = (typeof SHAPES)[number];

export type ProceduralGenome = {
  /** 背景两端色相 0..360 */
  bgHue: [number, number];
  /** 背景亮度 0..1 */
  bgLight: number;
  /** 背景渐变角度 0..360 */
  bgAngle: number;
  shape: Shape;
  /** 图形数量 1..60 */
  count: number;
  /** 图形大小（相对画面宽度）0.03..0.7 */
  size: number;
  /** 图形主色相 0..360 */
  hue: number;
  /** 图形之间色相差 0..180 */
  hueSpread: number;
  /** 饱和度 0..1 */
  saturation: number;
  /** 0 = 整齐网格，1 = 完全散乱 */
  scatter: number;
  /** 0 = 实心，1 = 只描边 */
  outline: number;
  /** 旋转幅度 0..1 */
  rotation: number;
  /** 透明度 0.2..1 */
  opacity: number;
  /** 位置等细节的随机种子 */
  seed: number;
};

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const wrapHue = (h: number) => ((h % 360) + 360) % 360;

type NumKey = Exclude<keyof ProceduralGenome, "bgHue" | "shape" | "seed">;
const RANGES: Record<NumKey, [number, number]> = {
  bgLight: [0, 1],
  bgAngle: [0, 360],
  count: [1, 60],
  size: [0.03, 0.7],
  hue: [0, 360],
  hueSpread: [0, 180],
  saturation: [0, 1],
  scatter: [0, 1],
  outline: [0, 1],
  rotation: [0, 1],
  opacity: [0.2, 1],
};
const HUE_KEYS = new Set<NumKey>(["hue", "bgAngle"]);
const GENES = [...Object.keys(RANGES), "bgHue", "shape", "seed"] as const;

function between(rng: Rng, [lo, hi]: [number, number]) {
  return lo + rng() * (hi - lo);
}

export const proceduralFactory: Factory<ProceduralGenome> = {
  id: "procedural-v1",

  random(rng) {
    const g = {
      bgHue: [rng() * 360, rng() * 360],
      shape: SHAPES[Math.floor(rng() * SHAPES.length)],
      seed: Math.floor(rng() * 2 ** 31),
    } as Partial<ProceduralGenome>;
    for (const key of Object.keys(RANGES) as NumKey[]) {
      (g as Record<string, unknown>)[key] = between(rng, RANGES[key]);
    }
    g.count = Math.round(g.count as number);
    return g as ProceduralGenome;
  },

  mutate(genome, rng, strength) {
    const next: ProceduralGenome = {
      ...genome,
      bgHue: [...genome.bgHue] as [number, number],
    };
    // 每次只动少数几个基因：强度越大动得越多、幅度越大。
    const touches = 1 + Math.floor(rng() * (1 + strength * 3));
    for (let i = 0; i < touches; i++) {
      const gene = GENES[Math.floor(rng() * GENES.length)];
      if (gene === "shape") {
        next.shape = SHAPES[Math.floor(rng() * SHAPES.length)];
      } else if (gene === "seed") {
        next.seed = Math.floor(rng() * 2 ** 31);
      } else if (gene === "bgHue") {
        const k = rng() < 0.5 ? 0 : 1;
        next.bgHue[k] = wrapHue(next.bgHue[k] + gaussian(rng) * 90 * strength);
      } else {
        const key = gene as NumKey;
        const [lo, hi] = RANGES[key];
        const step = gaussian(rng) * (hi - lo) * 0.25 * strength;
        const value = next[key] + step;
        next[key] =
          key === "hue" || HUE_KEYS.has(key)
            ? wrapHue(value)
            : clamp(value, lo, hi);
      }
    }
    next.count = Math.round(next.count);
    return next;
  },

  distance(a, b) {
    // 每个看得见的基因各算 0..1 的差，再平均；seed 只管细节位置，不算。
    const hueDiff = (x: number, y: number) => {
      const d = Math.abs(x - y) % 360;
      return Math.min(d, 360 - d) / 180;
    };
    const diffs: number[] = [
      a.shape === b.shape ? 0 : 1,
      Math.min(hueDiff(a.bgHue[0], b.bgHue[0]), 1),
      Math.min(hueDiff(a.bgHue[1], b.bgHue[1]), 1),
      // 数量按对数比：1 和 3 的差别远大于 40 和 42。
      Math.abs(Math.log2(a.count) - Math.log2(b.count)) / Math.log2(60),
    ];
    for (const key of Object.keys(RANGES) as NumKey[]) {
      if (key === "count") {
        continue;
      }
      const [lo, hi] = RANGES[key];
      diffs.push(
        HUE_KEYS.has(key)
          ? hueDiff(a[key], b[key])
          : Math.abs(a[key] - b[key]) / (hi - lo)
      );
    }
    return diffs.reduce((x, y) => x + y, 0) / diffs.length;
  },

  cross(a, b, rng) {
    const child = {} as Record<string, unknown>;
    for (const gene of GENES) {
      const from = rng() < 0.5 ? a : b;
      const value = from[gene as keyof ProceduralGenome];
      child[gene] = Array.isArray(value) ? [...value] : value;
    }
    return child as ProceduralGenome;
  },
};

export function isProceduralGenome(value: unknown): value is ProceduralGenome {
  if (!value || typeof value !== "object") {
    return false;
  }
  const g = value as Record<string, unknown>;
  return (
    Array.isArray(g.bgHue) &&
    g.bgHue.length === 2 &&
    SHAPES.includes(g.shape as Shape) &&
    (Object.keys(RANGES) as NumKey[]).every(
      (k) => typeof g[k] === "number" && Number.isFinite(g[k])
    ) &&
    typeof g.seed === "number"
  );
}

// ---------- 照基因画图（SVG，9:16） ----------

const W = 900;
const H = 1600;

function shapePath(
  shape: Shape,
  cx: number,
  cy: number,
  r: number,
  angle: number
): string {
  const rot = `rotate(${angle.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})`;
  switch (shape) {
    case "circle":
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"`;
    case "ring":
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke-width="${(r * 0.25).toFixed(1)}"`;
    case "square":
      return `<rect x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(2 * r).toFixed(1)}" height="${(2 * r).toFixed(1)}" transform="${rot}"`;
    case "line":
      return `<rect x="${(cx - r * 1.6).toFixed(1)}" y="${(cy - r * 0.08).toFixed(1)}" width="${(3.2 * r).toFixed(1)}" height="${(0.16 * r).toFixed(1)}" transform="${rot}"`;
    case "triangle": {
      const pts = [0, 1, 2]
        .map((k) => {
          const a = ((angle + k * 120 - 90) * Math.PI) / 180;
          return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
        })
        .join(" ");
      return `<polygon points="${pts}"`;
    }
    case "star": {
      const pts = Array.from({ length: 10 }, (_, k) => {
        const a = ((angle + k * 36 - 90) * Math.PI) / 180;
        const rr = k % 2 === 0 ? r : r * 0.45;
        return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
      }).join(" ");
      return `<polygon points="${pts}"`;
    }
    default:
      return `<circle cx="${cx}" cy="${cy}" r="${r}"`;
  }
}

export function renderProceduralSvg(g: ProceduralGenome): string {
  const rng = seededRng(g.seed);
  const bgL = 8 + g.bgLight * 80;
  const sat = Math.round(g.saturation * 100);
  const a = (g.bgAngle * Math.PI) / 180;
  const x2 = (50 + 50 * Math.cos(a)).toFixed(1);
  const y2 = (50 + 50 * Math.sin(a)).toFixed(1);
  const x1 = (100 - Number(x2)).toFixed(1);
  const y1 = (100 - Number(y2)).toFixed(1);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">`,
    `<defs><linearGradient id="g" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">`,
    `<stop offset="0" stop-color="hsl(${g.bgHue[0].toFixed(0)} ${Math.round(sat * 0.6)}% ${bgL.toFixed(0)}%)"/>`,
    `<stop offset="1" stop-color="hsl(${g.bgHue[1].toFixed(0)} ${Math.round(sat * 0.6)}% ${(bgL * 0.7).toFixed(0)}%)"/>`,
    `</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>`,
  ];
  const cols = Math.max(1, Math.round(Math.sqrt(g.count * (W / H))));
  const rows = Math.max(1, Math.ceil(g.count / cols));
  const r = (g.size * W) / 2;
  const shapeL = bgL > 50 ? 30 : 65;
  for (let i = 0; i < g.count; i++) {
    const gx = ((i % cols) + 0.5) * (W / cols);
    const gy = (Math.floor(i / cols) + 0.5) * (H / rows);
    const cx = gx * (1 - g.scatter) + rng() * W * g.scatter;
    const cy = gy * (1 - g.scatter) + rng() * H * g.scatter;
    const hue = wrapHue(g.hue + (rng() - 0.5) * 2 * g.hueSpread);
    const color = `hsl(${hue.toFixed(0)} ${sat}% ${shapeL}%)`;
    const angle = (rng() - 0.5) * 360 * g.rotation;
    const size = r * (0.6 + rng() * 0.8);
    const outlined = g.shape === "ring" || rng() < g.outline;
    const paint = outlined
      ? ` fill="none" stroke="${color}" stroke-width="${Math.max(2, size * 0.12).toFixed(1)}"`
      : ` fill="${color}"`;
    parts.push(
      `${shapePath(g.shape, cx, cy, size, angle)}${paint} opacity="${g.opacity.toFixed(2)}"/>`
    );
  }
  parts.push("</svg>");
  return parts.join("");
}

export function proceduralDataUrl(g: ProceduralGenome): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderProceduralSvg(g))}`;
}
