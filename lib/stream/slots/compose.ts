// 用留下价值的料，拼出一句新提示词。料的价值有两本账：
// - 全世界的账（prior.ts）：200 万次真人出图里，这句话被反复画过、这样料被很多人用过；
// - 他自己的账（ledger.ts）：他每次看、赞、截图记到料上的分。
// 他的账薄时多按全世界的账挑，他刷得越多越按他自己的账挑。不看图、不起名字。
import type { Rng } from "../recipe/factory";
import type { Corpus } from "./corpus";
import { type PhraseBook, pickWeighted, valueOf } from "./ledger";
import { splitPhrases } from "./phrases";
import { drawPrompt, loadPrior, type WorldPrior, worldValue } from "./prior";

/** 他判断过多少张时，两本账各占一半。 */
const HALF_WAY = 40;

/** 他自己的账占多少：0 = 全按全世界的账，越接近 1 越按他的。 */
export function ownShare(judgedCount: number): number {
  return judgedCount / (judgedCount + HALF_WAY);
}

function basePrompt(
  c: Corpus,
  prior: WorldPrior | null,
  ids: number[],
  rng: Rng
): string {
  if (ids.length === 0) {
    return prior
      ? c.prompts[drawPrompt(prior, rng)]
      : c.prompts[Math.floor(rng() * c.prompts.length)];
  }
  // 含这样料的句子里，被全世界留下得多的句子更常被选作底子。
  const pick = prior
    ? pickWeighted(ids, (i) => prior.promptWeight[i], rng)
    : ids[Math.floor(rng() * ids.length)];
  return c.prompts[pick ?? ids[0]];
}

export function composePrompt(
  c: Corpus,
  book: PhraseBook,
  rng: Rng,
  {
    explore = 0.3,
    judgedCount = 0,
  }: { explore?: number; judgedCount?: number } = {}
): string {
  const prior = loadPrior(c.prompts.length);
  const own = ownShare(judgedCount);
  const valued = [...book.keys()]
    .filter((p) => c.slots.slotOf.has(p) && valueOf(book, p) > 0)
    .map((p) => ({ p, v: valueOf(book, p) }));
  // 底子：按他的账挑一样他留下价值的料，找含它的真实句子；他的账薄（或没挑中）时，按全世界的账抽一句。
  const anchor = rng() < own ? pickWeighted(valued, (x) => x.v, rng) : null;
  const base = basePrompt(
    c,
    prior,
    anchor ? (c.index.get(anchor.p) ?? []) : [],
    rng
  );
  // 底子按逗号原样切开（不丢长的主体描述），每段另算一个料名用来认槽位。
  const raw = base.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  const keys = raw.map((x) => splitPhrases(x)[0] ?? "");
  const parts = keys.filter(Boolean);
  const slotOf = (p: string) => c.slots.slotOf.get(p) ?? -1;
  const anchorSlot = anchor ? slotOf(anchor.p) : -2;
  // 其它他留下价值的料各取一个，按槽位换掉底子里同槽位的料（没有就追加）。
  const wanted = new Map<number, string>();
  const swaps = Math.round(3 * own) + (valued.length > 0 ? 1 : 0);
  for (let i = 0; i < swaps; i++) {
    const w = pickWeighted(valued, (x) => x.v, rng);
    if (w && slotOf(w.p) >= 0 && slotOf(w.p) !== anchorSlot) {
      wanted.set(slotOf(w.p), w.p);
    }
  }
  // 探索：底子里随便一个槽位，换成同槽位里另一样料，用的人越多越常被选中。
  if (rng() < explore) {
    const slotted = parts.filter((p) => slotOf(p) >= 0 && p !== anchor?.p);
    const target = slotted[Math.floor(rng() * slotted.length)];
    const m = target ? c.slots.members[slotOf(target)] : undefined;
    if (target && m && m.length > 1) {
      const swap = prior
        ? pickWeighted(m, (p) => worldValue(prior, p), rng)
        : m[Math.floor(rng() * Math.min(m.length, 60))];
      if (swap) {
        wanted.set(slotOf(target), swap);
      }
    }
  }
  const out = raw.slice();
  const taken = new Set<number>();
  for (const [slot, ph] of wanted) {
    const at = keys.findIndex(
      (k, i) => !taken.has(i) && k && slotOf(k) === slot && k !== anchor?.p
    );
    if (at >= 0) {
      out[at] = ph;
      taken.add(at);
    } else if (!keys.includes(ph)) {
      out.push(ph);
    }
  }
  return out.join(", ");
}

/**
 * 两张作品的料组合成一句（不是把两句话的意思搅在一起）：以 a 这句为底，
 * 从 b 那句里挑最多三样能认出槽位的料，换掉 a 里同槽位的那段（没有就加在后面）。
 * 例：a 的人物 + b 的衣服 / 光线 / 画风，拼成一张以前没同框过的。
 */
export function crossPrompts(c: Corpus, a: string, b: string, rng: Rng): string {
  const slotOf = (p: string) => c.slots.slotOf.get(p) ?? -1;
  const raw = a.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  const keys = raw.map((x) => splitPhrases(x)[0] ?? "");
  const donors = splitPhrases(b).filter((p) => slotOf(p) >= 0 && !keys.includes(p));
  for (let i = donors.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [donors[i], donors[j]] = [donors[j], donors[i]];
  }
  const out = raw.slice();
  const used = new Set<number>();
  for (const d of donors.slice(0, 1 + Math.floor(rng() * 3))) {
    const at = keys.findIndex((k, i) => i > 0 && !used.has(i) && k && slotOf(k) === slotOf(d));
    if (at >= 0) {
      out[at] = d;
      used.add(at);
    } else {
      out.push(d);
    }
  }
  return out.join(", ");
}
