// 刷驱动生产：他留下了哪一张，就从那一张往下造几张，进公共池。不管给谁看（见 README.md）。
// 没有“个人口味”这回事（老板 2026-12-15：“刷的动作就在驱动生产，围绕这个就足够了”）：
// 不记他喜欢什么，不给人建档案，只认“这一张被留下了”。
import { randomUUID } from "node:crypto";
import { LATENT_FACTORY } from "../latent/genome";
import { latentConfigured, latentDailyCap } from "../latent/render";
import { childrenQueued, dispatch, enqueueBatch } from "../queue";
import { imagesToday, newSourceArtifacts } from "../recipe/store";
import { tweakWork } from "../record";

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
  const room = latentDailyCap() - (await imagesToday(LATENT_FACTORY)).planned;
  if (kept.length > 0 && room > 0) {
    for (const source of await newSourceArtifacts(kept)) {
      if (await childrenQueued(visitor, source.id)) {
        continue;
      }
      // 怎么改由这件作品自己的工厂决定（record/workflows.ts），这里不管是图还是别的。
      const variants = tweakWork(source, {
        type: "keep",
        count: VARIANTS_PER_KEEP,
      });
      await enqueueBatch(
        visitor,
        source.factory,
        variants.map((next) => ({
          id: randomUUID(),
          ...next,
          arm: "mine" as const,
          maker: visitor,
          urgent: true,
        }))
      );
    }
  }
  await dispatch();
}
