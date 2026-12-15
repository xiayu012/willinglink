// 「出图过程」本身当作品的全部输入（老板 2026-12-14：不要靠谁去判断、给料起名字，
// 光线、氛围、电影感这些说不出名字的东西也在生产过程里，直接用算法改生产过程）。
//
// 一张图 = 两份加权混合，交给自己跑的 FLUX.2 Klein（workers/stream-gpu/handler.py）：
//   noise：几份种子噪声按权重混合（模型从哪片随机噪声长出这张图）
//   text ：几句描述的提示词向量按权重混合（模型读到的意思）
// 同样的输入永远出同一张图，所以这两行就是无损的生产记录。
//
// 每张新作品只有一个来源（老板 2026-12-15：不要跨图片结合，以后还要做版权）：
// 把两张作品按比例混合的做法全部拿掉了，不要加回来。早先混出来的旧作品还能读，但不再发。

import type { Rng } from "../recipe/factory";
import { type PromptGenome, promptFactory, promptText } from "../recipe/prompt";
import { loadCorpus, worldPrompt } from "../slots/corpus";

export const LATENT_FACTORY = "latent-v1";

export type NoisePart = { seed: number; w: number };
export type TextPart = { prompt: string; w: number };
export type LatentGenome = {
  noise: NoisePart[];
  text: TextPart[];
  /** 拿来当来料的图（作品编号，只能一张），见 refs.ts */
  refs?: string[];
  /** 有来料图时，真正交给机器的那句话（text 只给推荐比远近用） */
  ask?: string;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** 一份混合最多保留几样（太多的话最小的那些几乎不起作用，丢掉）。 */
const MAX_PARTS = 8;
const MAX_SEED = 2 ** 31;

export function isLatentGenome(value: unknown): value is LatentGenome {
  if (!value || typeof value !== "object") {
    return false;
  }
  const g = value as Record<string, unknown>;
  const okNoise =
    Array.isArray(g.noise) &&
    g.noise.length > 0 &&
    g.noise.length <= MAX_PARTS &&
    g.noise.every(
      (p) =>
        p &&
        Number.isInteger((p as NoisePart).seed) &&
        (p as NoisePart).seed >= 0 &&
        (p as NoisePart).seed < MAX_SEED &&
        Number.isFinite((p as NoisePart).w) &&
        // 噪声的权重可以是负的（进化策略往背离划走的那张走）；提示词的权重仍须为正。
        (p as NoisePart).w !== 0
    );
  const okText =
    Array.isArray(g.text) &&
    g.text.length > 0 &&
    g.text.length <= MAX_PARTS &&
    g.text.every(
      (p) =>
        p &&
        typeof (p as TextPart).prompt === "string" &&
        (p as TextPart).prompt.length > 0 &&
        (p as TextPart).prompt.length <= 600 &&
        Number.isFinite((p as TextPart).w) &&
        (p as TextPart).w > 0
    );
  const okRefs =
    g.refs === undefined ||
    (Array.isArray(g.refs) &&
      // 只能有一个来源；早先两张合成的作品从此不再算数，不发也不往下造。
      g.refs.length === 1 &&
      g.refs.every((r) => typeof r === "string" && UUID.test(r)) &&
      typeof g.ask === "string" &&
      g.ask.length > 0 &&
      g.ask.length <= 1200);
  return okNoise && okText && okRefs;
}

/** 分量最大的那句描述。 */
export const mainPrompt = (g: LatentGenome) =>
  [...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "";

export function freshSeed(rng: Rng) {
  return Math.floor(rng() * MAX_SEED);
}

/** 一句新描述：从词表随便拼一句（只当原材料供应，不代表谁的口味）。 */
function freshPrompt(rng: Rng) {
  const corpus = loadCorpus();
  if (corpus) {
    return worldPrompt(corpus, rng).slice(0, 400);
  }
  const recipe: Record<string, unknown> = {};
  for (const kind of promptFactory.kinds) {
    recipe[kind] = promptFactory.freshPart(kind, rng);
  }
  return promptText(promptFactory.join(recipe) as PromptGenome);
}

/** 全新的一张：一份新噪声 + 一句新描述。 */
/** 老词表（手写小词表）画的：句尾带这句。新料库上线后，这类作品不再发、不再往下传。 */
export const OLD_VOCAB = /Vertical 9:16 composition/;

export function isOldVocab(g: LatentGenome): boolean {
  return g.text.some((t) => OLD_VOCAB.test(t.prompt));
}

export function freshLatent(rng: Rng): LatentGenome {
  return {
    noise: [{ seed: freshSeed(rng), w: 1 }],
    text: [{ prompt: freshPrompt(rng), w: 1 }],
  };
}

/** 早先用好几句描述混出来的旧作品：来源不止一个，不再发。 */
export const isMixed = (g: LatentGenome) => g.text.length > 1;
