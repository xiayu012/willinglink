// 真实提示词库（DiffusionDB 筛过的 6 万条）：料从这里来，不是人手写的词表。
// 槽位也是从这堆真实提示词里自己聚出来的（cluster.ts）。读不到库时回退到旧词表。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Rng } from "../recipe/factory";
import { buildSlots, type Slots } from "./cluster";
import { splitPhrases } from "./phrases";

export type Corpus = {
  prompts: string[];
  slots: Slots;
  /** 料 → 含有它的提示词编号 */
  index: Map<string, number[]>;
};

let cached: Corpus | null | undefined;

export function buildCorpus(prompts: string[]): Corpus {
  const slots = buildSlots(prompts);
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
    const prompts = raw.split("\n").map((s) => s.trim()).filter(Boolean);
    cached = prompts.length > 1000 ? buildCorpus(prompts) : null;
  } catch {
    cached = null;
  }
  return cached;
}

export function randomPrompt(c: Corpus, rng: Rng): string {
  return c.prompts[Math.floor(rng() * c.prompts.length)];
}
