// 真实提示词库（Midjourney 里作者自己放大过的 2.6 万句，来历见 data/stream/README.md）：料从这里来，不是人手写的词表。
// 槽位也是从这堆真实提示词里自己聚出来的（cluster.ts）。读不到库时回退到旧词表。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Rng } from "../recipe/factory";
import { buildSlots, loadSlotsFile, type Slots } from "./cluster";
import { splitPhrases } from "./phrases";
import { drawPrompt, loadPrior } from "./prior";

export type Corpus = {
  prompts: string[];
  slots: Slots;
  /** 料 → 含有它的提示词编号 */
  index: Map<string, number[]>;
};

let cached: Corpus | null | undefined;

export function buildCorpus(prompts: string[]): Corpus {
  const slots = loadSlotsFile(prompts) ?? buildSlots(prompts);
  const index = new Map<string, number[]>();
  prompts.forEach((p, i) => {
    for (const ph of splitPhrases(p)) {
      if (slots.slotOf.has(ph)) {
        const l = index.get(ph);
        if (l) {
          l.push(i);
        } else {
          index.set(ph, [i]);
        }
      }
    }
  });
  return { prompts, slots, index };
}

export function loadCorpus(): Corpus | null {
  if (cached !== undefined) {
    return cached;
  }
  try {
    const raw = gunzipSync(
      readFileSync(join(process.cwd(), "data/stream/prompts.txt.gz"))
    ).toString("utf8");
    const prompts = raw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    cached = prompts.length > 1000 ? buildCorpus(prompts) : null;
  } catch {
    cached = null;
  }
  return cached;
}

/** 纯随机：每句一样的机会（给没人用过的料留个被看见的机会）。 */
export function randomPrompt(c: Corpus, rng: Rng): string {
  return c.prompts[Math.floor(rng() * c.prompts.length)];
}

/**
 * 新的一句描述：大多按全世界的判断抽（被反复画过、料被很多人用过的句子更常抽到），
 * 四分之一纯随机。control 一般占一批的四成，所以纯随机约占一成。
 */
export function worldPrompt(c: Corpus, rng: Rng): string {
  const prior = loadPrior(c.prompts.length);
  if (!prior || rng() < 0.25) {
    return randomPrompt(c, rng);
  }
  return c.prompts[drawPrompt(prior, rng)];
}
