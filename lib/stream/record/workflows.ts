// 每条工作流登记：配方怎么写成阶段和配料、怎么原样还原成配方（不丢东西）、怎么“略微改”。
// 还有交给谁做。加新工厂 = 在 WORKFLOWS 里加一条，生产这一边别处都不用改（README.md 写了怎么登记）。

import {
  COMFY_FACTORY,
  COMFY_FLOWS,
  type ComfyGenome,
  comfySeed,
  DIALS,
  isComfyGenome,
  isSpot,
  MAX_SPOTS,
  styleOf,
  turnDials,
} from "../comfy/genome";
import {
  isLatentGenome,
  LATENT_FACTORY,
  type LatentGenome,
} from "../latent/genome";
import { tweakLatent, wordsOf } from "../latent/tweak";
import { type Factory, ingredientId, type Rng } from "../recipe/factory";
import { proceduralFactory } from "../recipe/procedural";
import { promptFactory } from "../recipe/prompt";
import { loadCorpus } from "../slots/corpus";
import { splitPhrases } from "../slots/phrases";
import {
  type Ingredient,
  type Intent,
  type Maker,
  type Spot,
  type Stage,
  workRef,
} from "./format";
import { current, listed, relit, steps, untouched } from "./spots";

export type Edits = { dials: Record<string, number>; spots: Spot[] };

export type Workflow = {
  factory: string;
  workflow: string;
  describe: (genome: unknown) => Stage[] | null;
  restore: (stages: Stage[]) => unknown;
  /**
   * 略微改：拿这一件作品自己的阶段和配料，照意图改出几份新的。只给它这一件，所以混不进别的作品。
   * 不写 = 这条工作流的作品不再往下造。
   */
  tweak?: (
    stages: Stage[],
    intent: Intent,
    rng: Rng,
    /** 这一件作品的编号 */
    id: string
  ) => Stage[][];
  /** 有人对着它说话时，拿给语言模型改的那句话 */
  words?: (stages: Stage[]) => string;
  /** 除了那句话还能怎么改：旋钮现在各在几档、已经重画过哪几小块。没有就是只能改话 */
  edits?: (stages: Stage[]) => Edits;
  /**
   * 交给谁做。lane 是队列里它自己的一条道，各道互不占位。用到时才加载。
   * 不写 = 不再生产，只读得出旧作品。
   */
  make?: { lane: string; maker: () => Promise<Maker> };
};

/** 身份只看种类和内容，不看是哪个工厂用的：同一句话用在图片和视频里，是同一样料。 */
const made = (kind: string, value: unknown, weight = 1): Ingredient => ({
  kind,
  id: ingredientId("", kind, value),
  ...(weight === 1 ? {} : { weight }),
  value,
});
const borrowed = (kind: string, ref: string): Ingredient => ({
  kind,
  id: ingredientId("", kind, ref),
  ref,
});

const only = (stages: Stage[], kind: string) =>
  stages.flatMap((s) => s.ingredients).filter((i) => i.kind === kind);

/**
 * 标签串里新加的那几个说重一点：六十来个旧标签里添一个“晚上”，不加重画出来还是白天（2026-12-24 试画）。
 * 不是标签串的、改动大到像重写的，一个字不动。
 */
export function stress(before: string, after: string): string {
  const tags = (s: string) => s.split(",").map((t) => t.trim());
  const old = new Set(tags(before));
  const now = tags(after);
  const fresh = now.filter((t) => t && !old.has(t));
  if (old.size < 15 || fresh.length === 0 || fresh.length > 8) {
    return after;
  }
  return now
    .map((t) => (fresh.includes(t) && !/[():]/.test(t) ? `(${t}:1.25)` : t))
    .join(", ");
}

/** 描述里属于某个槽位的料（槽位是从真实提示词里聚出来的，见 slots/cluster.ts）。 */
function slotsIn(prompts: string[]): Ingredient[] {
  const slotOf = loadCorpus()?.slots.slotOf;
  return [...new Set(prompts.flatMap(splitPhrases))]
    .filter((p) => (slotOf?.get(p) ?? -1) >= 0)
    .map((p) => made("slot", p));
}

/** 自己的显卡画的（FLUX.2 Klein 4B，四步）。 */
const klein: Workflow = {
  factory: "image",
  workflow: "klein4b-v1",
  describe(genome) {
    // 早期混过两张来料图的 isLatentGenome 不认，这里照样要读得出来。
    const g = genome as {
      noise?: { seed: number; w: number }[];
      text?: { prompt: string; w: number }[];
      refs?: string[];
      ask?: string;
    } | null;
    const single = { ...g, refs: g?.refs?.slice(0, 1) };
    if (!g || !isLatentGenome(single)) {
      return null;
    }
    // 有来料图时，交给机器的是 ask 那句话，text 只是画面描述。
    const edits = g.refs !== undefined;
    return [
      {
        name: "render",
        ingredients: [
          ...(g.refs ?? []).map((id) => borrowed("source-image", workRef(id))),
          ...(g.ask === undefined ? [] : [made("instruction", g.ask)]),
          ...single.text.map((t) =>
            made(edits ? "description" : "prompt", t.prompt, t.w)
          ),
          ...single.noise.map((n) => made("seed", n.seed, n.w)),
          ...slotsIn(single.text.map((t) => t.prompt)),
        ],
      },
    ];
  },
  restore(stages) {
    const refs = only(stages, "source-image");
    const [ask] = only(stages, "instruction");
    return {
      noise: only(stages, "seed").map((i) => ({
        seed: i.value,
        w: i.weight ?? 1,
      })),
      text: only(stages, refs.length > 0 ? "description" : "prompt").map(
        (i) => ({ prompt: i.value, w: i.weight ?? 1 })
      ),
      ...(refs.length > 0
        ? { refs: refs.map((i) => i.ref?.slice("work:".length)) }
        : {}),
      ...(ask ? { ask: ask.value } : {}),
    };
  },
  tweak: (stages, intent, rng) =>
    tweakLatent(klein.restore(stages) as LatentGenome, intent, rng).flatMap(
      (genome) => {
        const next = klein.describe(genome);
        return next ? [next] : [];
      }
    ),
  words: (stages) => wordsOf(klein.restore(stages) as LatentGenome),
  // 不再用它画（老板 2026-12-22）：没有 make，队列不会再派单给 stream-gpu。代码留着只为读懂旧记录。
};

/**
 * 老板的 ComfyUI 工作流（../comfy）。制作方法就是：哪条工作流、一句提示词、一个种子、画面尺寸。
 * 改一张就是改那句提示词、拧后期的旋钮、或只重画一小块，种子和尺寸不动；没人点名时不自己往下造（一张约 5 美分）。
 */
const comfy: Workflow = {
  factory: "image",
  workflow: "comfy-lonecat-v26",
  describe: (genome) =>
    isComfyGenome(genome)
      ? [
          {
            name: "render",
            ingredients: [
              made("workflow", genome.flow),
              made("prompt", genome.prompt),
              made("seed", genome.seed),
              made("size", `${genome.width}x${genome.height}`),
              ...Object.entries(genome.dials ?? {}).map(([name, level]) =>
                made("dial", { name, level })
              ),
              ...(genome.spots ?? []).map((spot) => made("spot", spot)),
              ...(genome.base
                ? [
                    {
                      ...borrowed("draft", workRef(genome.base.work)),
                      value: genome.base.done,
                    },
                  ]
                : []),
            ],
          },
        ]
      : null,
  restore(stages) {
    const one = (kind: string) => only(stages, kind)[0]?.value;
    const [width, height] = String(one("size")).split("x").map(Number);
    const all = <T>(kind: string) =>
      only(stages, kind).map((i) => i.value as T);
    const dials = all<{ name: string; level: number }>("dial");
    const spots = all<Spot>("spot");
    const [draft] = only(stages, "draft");
    return {
      flow: one("workflow"),
      prompt: one("prompt"),
      seed: one("seed"),
      width,
      height,
      ...(dials.length > 0
        ? { dials: Object.fromEntries(dials.map((d) => [d.name, d.level])) }
        : {}),
      ...(spots.length > 0 ? { spots } : {}),
      ...(draft?.ref
        ? { base: { work: draft.ref.slice("work:".length), done: draft.value } }
        : {}),
    };
  },
  tweak(stages, intent, rng, id) {
    if (intent.type !== "language") {
      return [];
    }
    const genome = comfy.restore(stages) as ComfyGenome;
    // 换了种子，画面全变了，原来圈的那几小块就不作数；旋钮是他要的味道，留着。
    const before = intent.again ? [] : (genome.spots ?? []);
    // 整张换时间的那几块单独放在最前面，不算进改过的东西的编号。
    // 改图模型改过的旧作品（带 ask）只能从底稿接着画，新的一律接在最后
    const late = before.some((s) => s.ask);
    const ahead = (s: Spot) => Boolean(s.light) && !late;
    const light = intent.light && !intent.again ? relit(intent.light) : [];
    const things = before.filter((s) => !ahead(s));
    const lights =
      light.length > 0 && !late ? light : before.filter(ahead);
    const all = [
      ...lights,
      ...(isSpot(intent.spot)
        ? listed(things, intent.spot, intent.again ? null : intent.of)
        : things),
      ...(late ? light : []),
    ];
    const spots = [...lights, ...all.slice(lights.length).slice(-MAX_SPOTS)];
    // 沿用这张图自己那份；他嘴上明说要换画法、或要重画一张，才用现在的
    const style = intent.style ?? (intent.again ? styleOf(genome.flow) : null);
    const flow = style ? COMFY_FLOWS[style] : genome.flow;
    const prompt = stress(genome.prompt, intent.words).slice(0, 2000);
    // 底子没换、以前几步也没动，就从这一张的底稿接着画；不然只能从头画
    const fresh = steps(all.slice(before.length)).length;
    const base =
      !intent.again &&
      flow === genome.flow &&
      prompt === genome.prompt &&
      untouched(before, all)
        ? { work: id, done: Math.max(0, steps(spots).length - fresh) }
        : undefined;
    const next = comfy.describe({
      ...genome,
      dials: turnDials(genome.dials, intent.dials ?? {}),
      spots: spots.length > 0 ? spots : undefined,
      base,
      flow,
      prompt,
      seed: intent.again ? comfySeed(rng) : genome.seed,
    });
    return next ? [next] : [];
  },
  words: (stages) => (comfy.restore(stages) as ComfyGenome).prompt,
  edits(stages) {
    const { dials, spots } = comfy.restore(stages) as ComfyGenome;
    return {
      dials: Object.fromEntries(DIALS.map((d) => [d, dials?.[d] ?? 0])),
      spots: (spots ?? []).filter(current),
    };
  },
  make: {
    lane: "comfy",
    maker: async () => (await import("../comfy/maker")).comfyMaker,
  },
};

/** 早先那两种工厂本来就会把配方拆成一类一类的料，直接用它们自己的拆法。 */
function early<G>(f: Factory<G>): Workflow {
  return {
    factory: "image",
    workflow: f.id,
    describe: (genome) =>
      f.isGenome(genome)
        ? [
            {
              name: "render",
              ingredients: Object.entries(f.split(genome)).map(([k, v]) =>
                made(k, v)
              ),
            },
          ]
        : null,
    restore: (stages) =>
      f.join(
        Object.fromEntries(
          stages.flatMap((s) => s.ingredients).map((i) => [i.kind, i.value])
        )
      ),
  };
}

/** 作品表里的 factory 一栏 → 工作流 */
export const WORKFLOWS: Record<string, Workflow> = {
  [LATENT_FACTORY]: klein,
  [COMFY_FACTORY]: comfy,
  [promptFactory.id]: early(promptFactory),
  [proceduralFactory.id]: early(proceduralFactory),
};
