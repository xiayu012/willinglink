// 每条工作流登记两件事：它的配方怎么写成阶段和配料，以及怎么从配料原样还原成配方（不丢东西）。
// 加新工厂 = 在 WORKFLOWS 里加一条。别处都不用改。
import { isLatentGenome, LATENT_FACTORY } from "../latent/genome";
import { type Factory, ingredientId } from "../recipe/factory";
import { proceduralFactory } from "../recipe/procedural";
import { promptFactory } from "../recipe/prompt";
import { loadCorpus } from "../slots/corpus";
import { splitPhrases } from "../slots/phrases";
import { type Ingredient, type Stage, workRef } from "./format";

type Workflow = {
  factory: string;
  workflow: string;
  describe: (genome: unknown) => Stage[] | null;
  restore: (stages: Stage[]) => unknown;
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
  [promptFactory.id]: early(promptFactory),
  [proceduralFactory.id]: early(proceduralFactory),
};
