// 料账：他每次判断的分，按配方里每样料的分量，记到料的名下。只增不减，不按时间衰减。
import type { LatentGenome } from "../latent/genome";
import type { Rng } from "../recipe/factory";
import { splitPhrases } from "./phrases";

export type PhraseBook = Map<string, { sum: number; n: number }>;

/** score：他对这张图的分；每个描述里的每个短语分到 score * 这句话的权重 / 短语数 */
export function bookOf(
  judged: { genome: LatentGenome; score: number }[]
): PhraseBook {
  const book: PhraseBook = new Map();
  for (const { genome, score } of judged) {
    const total = genome.text.reduce((s, t) => s + t.w, 0) || 1;
    for (const t of genome.text) {
      const phrases = splitPhrases(t.prompt);
      if (phrases.length === 0) {
        continue;
      }
      const share = (score * (t.w / total)) / Math.sqrt(phrases.length);
      for (const p of phrases) {
        const e = book.get(p) ?? { sum: 0, n: 0 };
        e.sum += share;
        e.n += 1;
        book.set(p, e);
      }
    }
  }
  return book;
}

/** 一个料对他的价值：平均功劳，先验当作 3 次 0 分（看得少的不轻易下结论）。 */
export function valueOf(book: PhraseBook, phrase: string): number {
  const e = book.get(phrase);
  return e ? e.sum / (e.n + 3) : 0;
}

export function pickWeighted<T>(items: T[], weight: (t: T) => number, rng: Rng): T | null {
  const total = items.reduce((s, t) => s + Math.max(0, weight(t)), 0);
  if (total <= 0) {
    return items.length > 0 ? items[Math.floor(rng() * items.length)] : null;
  }
  let r = rng() * total;
  for (const t of items) {
    r -= Math.max(0, weight(t));
    if (r <= 0) {
      return t;
    }
  }
  return items[items.length - 1];
}
