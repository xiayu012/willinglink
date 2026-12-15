// 后台生产：他明确留下一张时，从它往下造少量变体进公共池。不管给谁看（见 README.md）。
import { randomUUID } from "node:crypto";
import { esChild } from "../latent/es";
import {
  isLatentGenome,
  LATENT_FACTORY,
  type LatentGenome,
} from "../latent/genome";
import { lineOf, nextOnLine } from "../latent/line";
import { latentConfigured, latentDailyCap } from "../latent/render";
import { childrenQueued, dispatch, enqueueBatch } from "../queue";
import { imagesToday, recentJudged } from "../recipe/store";
import { scoreJudgments } from "../recipe/value";
import { loadCorpus } from "../slots/corpus";
import { bookOf } from "../slots/ledger";

/** 他留下一张，从它往下造几张变体。少量：是池子里的一份额外供给，不是主菜。 */
export const VARIANTS_PER_KEEP = 4;

/**
 * 看刚交上来的判断里有没有明确留下的一张；有就从它往下造几张变体，排进出图队列。
 * 然后把队列往前推（库存不够时 dispatch 里会顺手补风格各异的库存）。
 */
export async function produceFromJudgments(
  visitor: string,
  justJudged: Set<string>
): Promise<void> {
  if (!latentConfigured()) {
    return;
  }
  if ((await imagesToday(LATENT_FACTORY)).planned >= latentDailyCap()) {
    return;
  }
  const judged = (await recentJudged<LatentGenome>(visitor, 2000, true)).filter(
    (j) => isLatentGenome(j.genome)
  );
  const line = lineOf(judged);
  const corpus = loadCorpus();
  if (
    line?.explicit &&
    justJudged.has(line.headId) &&
    corpus &&
    !(await childrenQueued(visitor, line.headId))
  ) {
    const scores = scoreJudgments(judged);
    const book = bookOf(
      judged.map((j) => ({
        genome: j.genome,
        score: scores.get(j.artifactId) ?? 0,
      }))
    );
    const items: Parameters<typeof enqueueBatch>[2] = [];
    for (let i = 0; i < VARIANTS_PER_KEEP; i++) {
      const es = i % 2 === 1 ? esChild(judged, Math.random) : null;
      items.push({
        id: randomUUID(),
        genome: (es
          ? es.genome
          : nextOnLine(line, corpus, book, Math.random)) as unknown,
        arm: "mine" as const,
        maker: visitor,
        parents: es ? es.parents : [line.headId],
        urgent: true,
      });
    }
    await enqueueBatch(visitor, LATENT_FACTORY, items);
  }
  await dispatch();
}
