// 换词重画：留着这张图自己的那句话，换掉里面一两样东西（同一个槽位里的别的料），用全新的噪声重画。
// 换上的料只从全站公用的词库里挑，用的人越多越常被挑中；不从别的作品里拿，每张新作品只有一个来源。
import type { Rng } from "../recipe/factory";
import type { Corpus } from "../slots/corpus";
import { splitPhrases } from "../slots/phrases";
import { loadPrior, pickWeighted, worldValue } from "../slots/prior";
import { replaceUnit } from "../slots/units";
import { freshSeed, type LatentGenome, mainPrompt } from "./genome";

export function swapWords(
  source: LatentGenome,
  c: Corpus,
  rng: Rng
): LatentGenome {
  const prior = loadPrior(c.prompts.length);
  const slotOf = (p: string) => c.slots.slotOf.get(p) ?? -1;
  let out = mainPrompt(source);
  const units = splitPhrases(out);
  const open = units.filter((u) => slotOf(u) >= 0);
  const want = 1 + Math.floor(rng() * 2);
  for (let changed = 0; changed < want && open.length > 0; ) {
    const pick = open.splice(Math.floor(rng() * open.length), 1)[0];
    const swap = pickWeighted(
      (c.slots.members[slotOf(pick)] ?? [])
        .filter((p) => !units.includes(p))
        .slice(0, 400),
      (p) => (prior ? worldValue(prior, p) : 1),
      rng
    );
    if (swap) {
      out = replaceUnit(out, pick, swap);
      changed++;
    }
  }
  return {
    noise: [{ seed: freshSeed(rng), w: 1 }],
    text: [{ prompt: out.slice(0, 400), w: 1 }],
  };
}
