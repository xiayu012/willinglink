// 「出图过程」本身当作品的全部输入（老板 2026-12-14：不要靠谁去判断、给料起名字，
// 光线、氛围、电影感这些说不出名字的东西也在生产过程里，直接用算法改生产过程）。
//
// 一张图 = 两份加权混合，交给自己跑的 FLUX.2 Klein（workers/stream-gpu/handler.py）：
//   noise：几份种子噪声按权重混合（模型从哪片随机噪声长出这张图）
//   text ：几句描述的提示词向量按权重混合（模型读到的意思）
// 同样的输入永远出同一张图，所以这两行就是无损的生产记录。
//
// 算法只做两种动作，不看图、不理解内容：
//   blend：两张作品的过程按比例混合（出它们「之间」的那张）
//   nudge：在一张作品的过程上掺一点新噪声 / 新描述（往旁边挪一小步）

import type { Rng } from "../recipe/factory";
import { type PromptGenome, promptFactory, promptText } from "../recipe/prompt";
import { loadCorpus, worldPrompt } from "../slots/corpus";

export const LATENT_FACTORY = "latent-v1";

export type NoisePart = { seed: number; w: number };
export type TextPart = { prompt: string; w: number };
export type LatentGenome = {
  noise: NoisePart[];
  text: TextPart[];
  /** 拿来当来料的图（作品编号，最多两张），见 refs.ts */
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
      g.refs.length > 0 &&
      g.refs.length <= 2 &&
      g.refs.every((r) => typeof r === "string" && UUID.test(r)) &&
      typeof g.ask === "string" &&
      g.ask.length > 0 &&
      g.ask.length <= 1200);
  return okNoise && okText && okRefs;
}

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

/** 合并同一份种子 / 同一句话，去掉太小的，权重归一到和为 1。 */
function tidy<T extends { w: number }>(parts: T[], key: (p: T) => string): T[] {
  const merged = new Map<string, T>();
  for (const p of parts) {
    const k = key(p);
    const prev = merged.get(k);
    merged.set(k, prev ? { ...prev, w: prev.w + p.w } : { ...p });
  }
  const kept = [...merged.values()]
    .filter((p) => p.w > 0)
    .sort((a, b) => b.w - a.w)
    .slice(0, MAX_PARTS);
  const total = kept.reduce((s, p) => s + p.w, 0);
  return kept.map((p) => ({ ...p, w: Math.round((p.w / total) * 1e4) / 1e4 }));
}

function normalize(g: LatentGenome): LatentGenome {
  return {
    noise: tidy(g.noise, (p) => String(p.seed)),
    text: tidy(g.text, (p) => p.prompt),
  };
}

function scale<T extends { w: number }>(parts: T[], k: number): T[] {
  const total = parts.reduce((s, p) => s + p.w, 0) || 1;
  return parts.map((p) => ({ ...p, w: (p.w / total) * k }));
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

/** 两张作品的过程按比例混合：a 占 alpha。 */
export function blend(
  a: LatentGenome,
  b: LatentGenome,
  alpha: number
): LatentGenome {
  return normalize({
    noise: [...scale(a.noise, alpha), ...scale(b.noise, 1 - alpha)],
    text: [...scale(a.text, alpha), ...scale(b.text, 1 - alpha)],
  });
}

/**
 * 在一张作品的过程上挪一小步：掺进 step 比例的新噪声；偶尔也掺一点新描述。
 * step 越小越像原图。
 */
export function nudge(
  g: LatentGenome,
  rng: Rng,
  step: number,
  textChance = 0.3,
  textSource: (rng: Rng) => string = freshPrompt,
  /** 给了就在原描述上换料（一句话），不再把另一整句按比例搅进来（搅出来的画面是糊的） */
  textEdit?: (prompt: string, rng: Rng) => string
): LatentGenome {
  const noise = [
    ...scale(g.noise, 1 - step),
    { seed: freshSeed(rng), w: step },
  ];
  const main = [...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "";
  const text =
    rng() < textChance
      ? textEdit
        ? [{ prompt: textEdit(main, rng).slice(0, 400), w: 1 }]
        : [
            ...scale(g.text, 1 - step),
            { prompt: textSource(rng).slice(0, 400), w: Math.max(step, 0.4) },
          ]
      : textEdit
        ? // 父本以前搅过好几句的，只留分量最大的那句，不再往下传糊的
          [{ prompt: main, w: 1 }]
        : g.text;
  return normalize({ noise, text });
}

/** 两份过程有多像（0..1）：共享的种子和描述按权重重合多少。只用来挑池子里的作品。 */
export function overlap(a: LatentGenome, b: LatentGenome): number {
  const share = <T extends { w: number }>(
    x: T[],
    y: T[],
    key: (p: T) => string
  ) => {
    const ym = new Map(y.map((p) => [key(p), p.w]));
    return x.reduce((s, p) => s + Math.min(p.w, ym.get(key(p)) ?? 0), 0);
  };
  return (
    0.6 * share(a.noise, b.noise, (p) => String(p.seed)) +
    0.4 * share(a.text, b.text, (p) => p.prompt)
  );
}
