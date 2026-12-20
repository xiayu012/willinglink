import "server-only";

// 藏在画面里的标记：眼睛看不出，压缩、缩放、截成 JPEG 以后还读得出来；裁掉一大块就读不出了。
// 把图缩成固定的 128×160 小格，每一位信息分给几百个格子，各自微微调亮或调暗。
// 放的是作品编号的前 48 位，加 16 位校验；其余的事（谁、什么时候）凭编号去查。
// 下面的常数和格子的分法一改，以前的图就读不出来了：要改就另开一版，旧的留着一起试。
import { createHash } from "node:crypto";
import sharp from "sharp";

const W = 128;
const H = 160;
const N = W * H;
const BITS = 64;
const PER_BIT = N / BITS;
/** 调亮调暗的量存进一个字节时放大几倍：最多能存 ±12 */
const SCALE = 10;

/** 每个格子归哪一位、朝哪个方向调。固定的，人人一样。 */
const { owner, sign } = (() => {
  let s = 0x57_4c_31_37;
  const next = () => {
    s = (s + 0x6d_2b_79_f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  const own = Uint8Array.from({ length: N }, (_, i) => i % BITS);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [own[i], own[j]] = [own[j], own[i]];
  }
  return {
    owner: own,
    sign: Int8Array.from({ length: N }, () => (next() < 0.5 ? -1 : 1)),
  };
})();

const check = (hex: string) =>
  createHash("sha256").update(`willinglink:${hex}`).digest("hex").slice(0, 4);

const toBits = (hex: string) =>
  [...hex].flatMap((c) => {
    const n = Number.parseInt(c, 16);
    return [8, 4, 2, 1].map((b) => (n & b ? 1 : -1));
  });

/** 每个格子比周围亮多少、周围有多花。 */
async function cells(image: Uint8Array | sharp.Sharp) {
  const grey = await (image instanceof Uint8Array ? sharp(image) : image)
    .flatten({ background: "#fff" })
    .greyscale()
    .resize(W, H, { fit: "fill" })
    .raw()
    .toBuffer();
  const rest = new Float32Array(N);
  const busy = new Float32Array(N);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let sum = 0;
      let n = 0;
      for (let j = Math.max(0, y - 2); j <= Math.min(H - 1, y + 2); j++) {
        for (let i = Math.max(0, x - 2); i <= Math.min(W - 1, x + 2); i++) {
          sum += grey[j * W + i];
          n++;
        }
      }
      const mean = sum / n;
      const d = grey[y * W + x] - mean;
      rest[y * W + x] = Math.max(-18, Math.min(18, d));
      busy[y * W + x] = Math.abs(d);
    }
  }
  return { rest, busy };
}

function scores(rest: Float32Array) {
  const sum = new Float32Array(BITS);
  for (let i = 0; i < N; i++) {
    sum[owner[i]] += rest[i] * sign[i];
  }
  return sum.map((v) => v / PER_BIT);
}

const toHex = (bits: boolean[]) =>
  Array.from({ length: BITS / 4 }, (_, i) =>
    bits
      .slice(i * 4, i * 4 + 4)
      .reduce((n, b) => n * 2 + (b ? 1 : 0), 0)
      .toString(16)
  ).join("");

/** 读出作品编号的前 12 位。没有标记就是 null。 */
export async function readMark(image: Uint8Array): Promise<string | null> {
  const score = scores((await cells(image)).rest);
  const bits = Array.from(score, (v) => v > 0);
  // 压得太狠时，最含糊的几位可能读反：在里面试着翻一两位，校验对得上就算读出来了。
  const shaky = Array.from(score.keys())
    .sort((a, b) => Math.abs(score[a]) - Math.abs(score[b]))
    .slice(0, 10);
  const tries = [
    [],
    ...shaky.map((a) => [a]),
    ...shaky.flatMap((a, i) => shaky.slice(i + 1).map((b) => [a, b])),
  ];
  for (const flips of tries) {
    const hex = toHex(bits.map((b, i) => (flips.includes(i) ? !b : b)));
    if (check(hex.slice(0, 12)) === hex.slice(12)) {
      return hex.slice(0, 12);
    }
  }
  return null;
}

/** 把编号藏进画面，返回还没压缩的图。push 越大越牢，也越容易看出来。 */
export async function addMark(image: Uint8Array, id: string, push: number) {
  const hex = id.replaceAll("-", "").slice(0, 12);
  const want = toBits(hex + check(hex));
  const { data, info } = await sharp(image)
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const raw = {
    width: info.width,
    height: info.height,
    channels: info.channels,
  } as const;
  const colours = info.channels < 3 ? 1 : 3;
  const before = await cells(sharp(data, { raw }));
  const change = new Float32Array(N);
  let out = data;
  let have = scores(before.rest);
  // 推一遍，看实际读数差多少，再补。画面本来偏反的、太亮太暗推不动的，靠后面几遍补上。
  for (let round = 0; round < 5; round++) {
    const map = Buffer.alloc(N);
    for (let i = 0; i < N; i++) {
      const bit = owner[i];
      // 花的地方多动一点，平的地方（天空）少动一点，才看不出来。
      const room = Math.min(1, before.busy[i] / 8);
      const most = Math.min(12, 1.5 * push + 5 * room);
      const add =
        Math.max(0, push - want[bit] * have[bit]) * (0.3 + 2 * room);
      change[i] = Math.max(
        -most,
        Math.min(most, change[i] + add * want[bit] * sign[i])
      );
      map[i] = Math.round(128 + change[i] * SCALE);
    }
    const wide = await sharp(map, { raw: { width: W, height: H, channels: 1 } })
      .resize(info.width, info.height, { fit: "fill", kernel: "cubic" })
      .extractChannel(0)
      .raw()
      .toBuffer();
    out = Buffer.from(data);
    for (let p = 0; p < wide.length; p++) {
      const add = (wide[p] - 128) / SCALE;
      for (let c = 0; c < colours; c++) {
        const at = p * info.channels + c;
        out[at] = Math.max(0, Math.min(255, Math.round(data[at] + add)));
      }
    }
    have = scores((await cells(sharp(out, { raw }))).rest);
    if (want.every((b, i) => b * have[i] >= push * 0.9)) {
      break;
    }
  }
  return sharp(out, { raw });
}
