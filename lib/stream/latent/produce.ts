// 用「出图过程」生产一批（latent-v1）：和配方工厂同样分三份、盲测，但生产动作只有算法。
//
// - mine：从他留下的作品里按分数挑（分数越高越常被挑），要么两张混合，要么一张往旁边挪一小步。
//   没有分类、没有起名字，留下的是哪张，过程就往哪张那边走。
// - pool：别人的判断造出来的作品，挑和他留下的作品过程重合最多的。
// - control：全新随机，盲测对照。

import type { Rng } from "../recipe/factory";
import {
  DEFAULT_PRODUCE,
  type Planned,
  type PoolItem,
  type ProduceOptions,
} from "../recipe/produce";
import { type Judged, scoreJudgments } from "../recipe/value";
import { composePrompt, crossPrompts } from "../slots/compose";
import { loadCorpus } from "../slots/corpus";
import { bookOf } from "../slots/ledger";
import { esChild } from "./es";
import {
  blend,
  freshLatent,
  isOldVocab,
  type LatentGenome,
  nudge,
  OLD_VOCAB,
  overlap,
} from "./genome";
import { lineOf, nextOnLine } from "./line";

/** 只从最好的这么多张里挑父本。 */
const TOP = 40;

export function produceLatentBatch(
  judged: Judged<LatentGenome>[],
  pool: PoolItem<LatentGenome>[],
  rng: Rng,
  options: ProduceOptions = DEFAULT_PRODUCE
): Planned<LatentGenome>[] {
  const scores = scoreJudgments(judged);
  const byId = new Map(judged.map((j) => [j.artifactId, j]));
  const parents = [...scores.entries()]
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOP)
    .map(([id, s]) => ({
      id,
      genome: (byId.get(id) as Judged<LatentGenome>).genome,
      s,
    }));
  const totalScore = parents.reduce((sum, p) => sum + p.s, 0);
  const pick = () => {
    let r = rng() * totalScore;
    for (const p of parents) {
      r -= p.s;
      if (r <= 0) {
        return p;
      }
    }
    return parents[parents.length - 1];
  };

  // 料账：他每次判断的分记到每个短语名下；新的描述从他留下价值的料里拼。
  const corpus = loadCorpus();
  const book = bookOf(
    judged.map((j) => ({
      genome: j.genome,
      score: scores.get(j.artifactId) ?? 0,
    }))
  );
  // 他在新料上判断过几张：老词表的判断记不到新料的账上，不算。
  const onNewMaterials = judged.filter((j) => !isOldVocab(j.genome)).length;
  const textSource = corpus
    ? (r: Rng) =>
        composePrompt(corpus, book, r, {
          explore: options.explore * 3,
          judgedCount: onNewMaterials,
        })
    : undefined;

  // 老词表（手写小词表，句尾带 "Vertical 9:16 composition."）的描述不再往下传：
  // 父本里的老描述换成新料拼的描述，种子照旧（构图、光影的底子留着）。
  // 老板 2026-12-14：“我刷了将近五十张图片了……我根本没有体会到呀”。
  if (textSource) {
    for (const p of parents) {
      if (p.genome.text.some((t) => OLD_VOCAB.test(t.prompt))) {
        const kept = p.genome.text.filter((t) => !OLD_VOCAB.test(t.prompt));
        const oldW = p.genome.text
          .filter((t) => OLD_VOCAB.test(t.prompt))
          .reduce((sum, t) => sum + t.w, 0);
        p.genome = {
          ...p.genome,
          text: [...kept, { prompt: textSource(rng).slice(0, 400), w: oldW }],
        };
      }
    }
  }

  // 在孩子的原描述上换料：料从他的账（和全世界的账）拼出的新句子里挑，换掉同槽位的那段。
  const textEdit =
    corpus && textSource
      ? (prompt: string, r: Rng) =>
          crossPrompts(corpus, prompt, textSource(r), r)
      : undefined;

  const out: Planned<LatentGenome>[] = [];
  const seen = new Set(judged.map((j) => j.artifactId));

  // 他刷出来的那条线：大头从他最近留下的那张往下造，刷的动作直接驱动生产。
  // 别人的、随机的只做调味。
  const line = corpus ? lineOf(judged) : null;
  if (line && corpus) {
    const lineWant = Math.round(options.batch * 0.7);
    for (let i = 0; i < lineWant; i++) {
      // 一半在词上换料（槽位），一半直接在两串来料数字上走（进化策略）。
      const es = i % 2 === 1 ? esChild(judged, rng) : null;
      out.push(
        es
          ? {
              source: "new",
              genome: es.genome,
              arm: "mine",
              parents: es.parents,
            }
          : {
              source: "new",
              genome: nextOnLine(line, corpus, book, rng),
              arm: "mine",
              parents: [line.headId],
            }
      );
    }
  }
  const lineCount = out.length;
  const shares = line
    ? { pool: 0.1, mine: 0.1 }
    : { pool: options.poolShare, mine: options.mineShare };

  // 池子：别人造的，和他留下的作品过程重合最多的。
  const poolWant = Math.round(options.batch * shares.pool);
  // 和他留下的作品过程有重合的排前面；没有重合的（大多数）随机摆几张进来，
  // 他留下了，那张就成了他的父本，之后两边的过程自然会重合起来。
  {
    const ranked = pool
      .filter((p) => !seen.has(p.artifactId))
      .map((p) => ({
        p,
        fit:
          parents.reduce(
            (sum, par) => sum + par.s * overlap(par.genome, p.genome),
            0
          ) +
          rng() * 1e-3,
      }))
      .sort((a, b) => b.fit - a.fit);
    for (const { p } of ranked.slice(0, poolWant)) {
      out.push({
        source: "pool",
        artifactId: p.artifactId,
        genome: p.genome,
        arm: "pool",
        maker: p.maker,
      });
    }
  }

  // 他自己的。
  const mineWant =
    parents.length > 0
      ? Math.round(options.batch * (shares.mine + shares.pool)) -
        (out.length - lineCount)
      : 0;
  for (let i = 0; i < mineWant; i++) {
    const a = pick();
    let genome: LatentGenome;
    let lineage = [a.id];
    if (parents.length > 1 && rng() < 0.5) {
      let b = pick();
      for (let t = 0; t < 4 && b === a; t++) {
        b = pick();
      }
      if (b === a) {
        genome = nudge(a.genome, rng, 0.25, 0.6, textSource, textEdit);
      } else {
        // 两张的料组合成一句新描述（不把两句话的意思搅成一团，那样画出来是糊的）；
        // 噪声照旧两张按比例混合。
        const mixed = blend(a.genome, b.genome, 0.3 + rng() * 0.4);
        const main = (g: LatentGenome) =>
          [...g.text].sort((x, y) => y.w - x.w)[0]?.prompt ?? "";
        genome = corpus
          ? {
              noise: mixed.noise,
              text: [
                {
                  prompt: crossPrompts(
                    corpus,
                    main(a.genome),
                    main(b.genome),
                    rng
                  ).slice(0, 400),
                  w: 1,
                },
              ],
            }
          : mixed;
        lineage = [a.id, b.id];
      }
    } else {
      // 步子有大有小：小步留住原图的感觉，大步才有新东西进来。
      genome = nudge(
        a.genome,
        rng,
        0.1 + rng() * options.explore * 3,
        0.6,
        textSource,
        textEdit
      );
    }
    out.push({ source: "new", genome, arm: "mine", parents: lineage });
  }

  while (out.length < options.batch) {
    out.push({ source: "new", genome: freshLatent(rng), arm: "control" });
  }
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(rng() * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
}
