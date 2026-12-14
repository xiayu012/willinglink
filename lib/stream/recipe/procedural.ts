// 程序画图工厂：免费、即时，用来先把「刷就是生产」整条闭环跑通。
// 配方是一组画法参数，分成四类料；同一份配方在浏览器和服务器里画出的图完全一样（纯函数 + 固定种子）。
// 以后接 ComfyUI / 出图接口时另写一个工厂，这个文件不用改。

import { type Factory, type Rng, seededRng } from "./factory";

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

/**
 * 四类料，每类管哪几个画法参数。四类拼起来正好是完整的一份基因（无损）。
 * - background 背景：两端色相、亮度、渐变方向
 * - motif 图形：什么形状、几个、多大
 * - color 颜色：主色相、色相差、饱和度、透明度
 * - texture 质感：散乱程度、描边、旋转、细节位置
 */
const KIND_KEYS = {
  background: ["bgHue", "bgLight", "bgAngle"],
  motif: ["shape", "count", "size"],
  color: ["hue", "hueSpread", "saturation", "opacity"],
  texture: ["scatter", "outline", "rotation", "seed"],
} as const satisfies Record<string, readonly (keyof ProceduralGenome)[]>;
type Kind = keyof typeof KIND_KEYS;
const KINDS = Object.keys(KIND_KEYS) as Kind[];

const round = (v: number, digits = 3) => Number(v.toFixed(digits));

function freshValue(key: keyof ProceduralGenome, rng: Rng): unknown {
  if (key === "bgHue") {
    return [round(rng() * 360, 1), round(rng() * 360, 1)];
  }
  if (key === "shape") {
    return SHAPES[Math.floor(rng() * SHAPES.length)];
  }
  if (key === "seed") {
    return Math.floor(rng() * 2 ** 31);
  }
  const [lo, hi] = RANGES[key];
  if (key === "count") {
    // 数量按对数均匀：1 个和 3 个的差别，远大于 40 和 42。
    return Math.round(
      Math.exp(Math.log(lo) + rng() * (Math.log(hi) - Math.log(lo)))
    );
  }
  return round(lo + rng() * (hi - lo));
}

export const proceduralFactory: Factory<ProceduralGenome> = {
  id: "procedural-v1",
  kinds: KINDS,

  split(genome) {
    const recipe: Record<string, Record<string, unknown>> = {};
    for (const kind of KINDS) {
      const part: Record<string, unknown> = {};
      for (const key of KIND_KEYS[kind]) {
        part[key] = genome[key];
      }
      recipe[kind] = part;
    }
    return recipe;
  },

  join(recipe) {
    const genome: Record<string, unknown> = {};
    for (const kind of KINDS) {
      Object.assign(genome, recipe[kind] as Record<string, unknown>);
    }
    return genome as ProceduralGenome;
  },

  freshPart(kind, rng) {
    const part: Record<string, unknown> = {};
    for (const key of KIND_KEYS[kind as Kind]) {
      part[key] = freshValue(key, rng);
    }
    return part;
  },

  varyPart(kind, part, rng) {
    const next: Record<string, unknown> = {
      ...(part as Record<string, unknown>),
    };
    // 动其中一个参数，幅度约为它取值范围的一成。
    const keys = KIND_KEYS[kind as Kind].filter((k) => k !== "seed");
    const key = keys[Math.floor(rng() * keys.length)];
    if (key === "shape") {
      next.shape = SHAPES[Math.floor(rng() * SHAPES.length)];
    } else if (key === "bgHue") {
      const hues = [...(next.bgHue as number[])];
      const k = rng() < 0.5 ? 0 : 1;
      hues[k] = round(wrapHue(hues[k] + (rng() - 0.5) * 72), 1);
      next.bgHue = hues;
    } else {
      const [lo, hi] = RANGES[key as NumKey];
      const value = (next[key] as number) + (rng() - 0.5) * 0.2 * (hi - lo);
      next[key] = HUE_KEYS.has(key as NumKey)
        ? round(wrapHue(value))
        : key === "count"
          ? Math.round(Math.min(hi, Math.max(lo, value)))
          : round(Math.min(hi, Math.max(lo, value)));
    }
    return next;
  },

  isGenome(value): value is ProceduralGenome {
    return isProceduralGenome(value);
  },
};

/**
 * 两张图看起来差多远（0 = 一样，1 = 完全不同）。生产不用它；
 * 机器人测试员用它模拟「人看到太像的会腻」。
 */
export function proceduralDistance(a: ProceduralGenome, b: ProceduralGenome) {
  const hueDiff = (x: number, y: number) => {
    const d = Math.abs(x - y) % 360;
    return Math.min(d, 360 - d) / 180;
  };
  const diffs: number[] = [
    a.shape === b.shape ? 0 : 1,
    hueDiff(a.bgHue[0], b.bgHue[0]),
    hueDiff(a.bgHue[1], b.bgHue[1]),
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
}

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
