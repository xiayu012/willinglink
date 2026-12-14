// 用他留下价值的料，拼出一句新提示词：
// 底子 = 一句真实提示词（含他最有价值的某个料）；再按槽位把其它有价值的料换进去；
// 偶尔从同一槽位里挪一个邻居料进来试试（探索）。不看图、不起名字。
import type { Rng } from "../recipe/factory";
import type { Corpus } from "./corpus";
import { type PhraseBook, pickWeighted, valueOf } from "./ledger";
import { splitPhrases } from "./phrases";

export function composePrompt(
  c: Corpus,
  book: PhraseBook,
  rng: Rng,
  explore = 0.3
): string {
  const valued = [...book.keys()]
    .filter((p) => c.slots.slotOf.has(p) && valueOf(book, p) > 0)
    .map((p) => ({ p, v: valueOf(book, p) }));
  const anchor = pickWeighted(valued, (x) => x.v, rng);
  if (!anchor) {
    return c.prompts[Math.floor(rng() * c.prompts.length)];
  }
  const ids = c.index.get(anchor.p) ?? [];
  const base = c.prompts[ids.length ? ids[Math.floor(rng() * ids.length)] : 0];
  const parts = splitPhrases(base);
  const slotOf = (p: string) => c.slots.slotOf.get(p) ?? -1;
  // 其它有价值的料各取一个，按槽位换掉底子里同槽位的料（没有就追加）
  const wanted = new Map<number, string>();
  for (let i = 0; i < 3; i++) {
    const w = pickWeighted(valued, (x) => x.v, rng);
    if (w && slotOf(w.p) !== slotOf(anchor.p)) {
      wanted.set(slotOf(w.p), w.p);
    }
  }
  if (rng() < explore) {
    const m = c.slots.members[slotOf(anchor.p)];
    if (m && m.length > 1) {
      wanted.set(slotOf(anchor.p), m[Math.floor(rng() * Math.min(m.length, 60))]);
    }
  }
  const out = parts.slice();
  for (const [slot, ph] of wanted) {
    const at = out.findIndex((p) => slotOf(p) === slot && p !== anchor.p);
    if (at >= 0) {
      out[at] = ph;
    } else if (!out.includes(ph)) {
      out.push(ph);
    }
  }
  return out.join(", ");
}
