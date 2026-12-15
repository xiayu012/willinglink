// 刷驱动生产：他留下了哪一张，就从那一张往下造几张，进公共池。不管给谁看（见 README.md）。
// 没有“个人口味”这回事（老板 2026-12-15：“刷的动作就在驱动生产，围绕这个就足够了”）：
// 不记他喜欢什么，不给人建档案，只认“这一张被留下了”。
import { randomUUID } from "node:crypto";
import {
  isLatentGenome,
  isMixed,
  LATENT_FACTORY,
  type LatentGenome,
} from "../latent/genome";
import { newPlace } from "../latent/refs";
import { latentConfigured, latentDailyCap } from "../latent/render";
import { swapWords } from "../latent/swap";
import { childrenQueued, dispatch, enqueueBatch } from "../queue";
import { imagesToday, newSourceArtifacts } from "../recipe/store";
import { loadCorpus } from "../slots/corpus";

/** 留下一张，从它往下造几张。 */
export const VARIANTS_PER_KEEP = 4;

/** kept：刚刚被留下（赞、收藏、截图、分享）的作品编号。 */
export async function produceFrom(
  visitor: string,
  kept: string[]
): Promise<void> {
  if (!latentConfigured()) {
    return;
  }
  const corpus = loadCorpus();
  const room = latentDailyCap() - (await imagesToday(LATENT_FACTORY)).planned;
  if (corpus && kept.length > 0 && room > 0) {
    for (const source of await newSourceArtifacts(kept)) {
      if (
        !isLatentGenome(source.genome) ||
        isMixed(source.genome) ||
        (await childrenQueued(visitor, source.id))
      ) {
        continue;
      }
      await enqueueBatch(
        visitor,
        LATENT_FACTORY,
        variantsOf(source.id, source.genome).map((genome) => ({
          id: randomUUID(),
          genome: genome as unknown,
          arm: "mine" as const,
          maker: visitor,
          parents: [source.id],
          urgent: true,
        }))
      );
    }
  }
  await dispatch();

  // 4 张里：三张拿这一张图当来料换个地方，一张同一句话换一两样料重画。每张都只有这一个来源。
  // 这张不适合当来料时（见 refs.ts）全部换词；本来就是拿图造出来的，没有完整的句子可换，就再换个地方。
  function variantsOf(id: string, genome: LatentGenome): LatentGenome[] {
    return Array.from(
      { length: VARIANTS_PER_KEEP },
      (_, i) =>
        (i < 3 || genome.refs ? newPlace(id, genome, Math.random) : null) ??
        swapWords(genome, corpus as NonNullable<typeof corpus>, Math.random)
    );
  }
}
