// 图片工厂的“略微改”：从一张图自己的配方出发，改出新的配方。
// 只动提示词和种子，不看成品图，不拿成品图当来料，也不混进别的作品（老板 2026-12-16 定的生产记录方案）。
import type { Rng } from "../recipe/factory";
import type { Intent } from "../record/format";
import { loadCorpus } from "../slots/corpus";
import {
  freshSeed,
  isLatentGenome,
  isMixed,
  type LatentGenome,
  mainPrompt,
} from "./genome";
import { otherPlace } from "./refs";
import { swapWords } from "./swap";

const reseed = (g: LatentGenome, rng: Rng): LatentGenome => ({
  ...g,
  noise: [{ seed: freshSeed(rng), w: 1 }],
});

/** 换掉一两样料，或者换个地方；没有可换的就返回 null。 */
function reword(g: LatentGenome, rng: Rng): LatentGenome | null {
  if (g.refs) {
    return otherPlace(g, rng);
  }
  const corpus = loadCorpus();
  const before = mainPrompt(g);
  const after = corpus ? swapWords(before, corpus, rng) : before;
  return after === before ? null : { ...g, text: [{ prompt: after, w: 1 }] };
}

/** 交给机器的那句话：他说话改图时，改的就是这一句。 */
export const wordsOf = (g: LatentGenome) => g.ask ?? mainPrompt(g);

export function tweakLatent(
  source: LatentGenome,
  intent: Intent,
  rng: Rng
): LatentGenome[] {
  // 早先混出来的作品来源不止一个，不再往下造。
  if (!isLatentGenome(source) || isMixed(source)) {
    return [];
  }
  if (intent.type === "language") {
    // 种子不动，只换那句话：没提到的地方尽量长得和原来一样。说“换一张”才换种子。
    const from = intent.again ? reseed(source, rng) : source;
    return [
      from.ask === undefined
        ? { ...from, text: [{ prompt: intent.words.slice(0, 590), w: 1 }] }
        : {
            ...from,
            text: [{ prompt: intent.picture.slice(0, 590), w: 1 }],
            ask: intent.words.slice(0, 1190),
          },
    ];
  }
  // 四张一轮：一张种子不动、换一两样料（和原图几乎一样，所以只要一张）；一张话不动、换种子；两张都换。
  return Array.from({ length: intent.count }, (_, i) => {
    const worded = i % 4 === 1 ? null : reword(source, rng);
    return worded && i % 4 === 0 ? worded : reseed(worded ?? source, rng);
  });
}
