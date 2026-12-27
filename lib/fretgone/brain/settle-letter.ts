// 先把信改定，再开口（2026-12-27 通读代码发现：原来说完话代码才核信、填空，回话里就叫用户去补已经填掉的空、去改信里的错）。
// 信只核一遍：这里核、填空，结果随这一轮带到出口（exitCheck）；信一个字没变就不再问判断模型和填空模型，变了照原样再核。
import type { BrainState } from "./brain";
import { fillHis, rightYear } from "./letter-blanks";
import { fromSaid } from "./letter-shorten";
import { noBlanks } from "./no-blanks";
import { ownLetter, sealLetter } from "./own-letter";
import { personSaid } from "./own-words";
import { selfFacts } from "./self-facts";
import { gateReply, hisWords } from "./web-path";

export type Settled = { letter: string; /** 拿掉了什么，要告诉他的那几句。 */ note: string; usd: number; check: string[]; removed: string[]; unchecked: boolean; steps: string[] };
export type Settle = (letter: string) => Promise<Settled | { letter: string; note: string; usd: number }>;

/** state：这一轮之前的对话；said：他这次说的话。改不成就用原来那封，出口照常核。 */
export const settler = (state: BrainState | undefined, said: string, gate: typeof gateReply = gateReply, fill: typeof noBlanks = noBlanks): Settle => async (letter) => {
  let asIs = { letter, note: "", usd: 0 };
  try {
    const messages = [...(state?.messages ?? []), { role: "user" as const, content: said }];
    const temp: BrainState = { ...(state ?? { drafts: [] }), messages };
    // talk 收尾时会做的那几样代码填写（brain.ts trueToDrafts）这里先做，信到出口才不会为此又变一次。
    const words = personSaid(messages);
    const written = rightYear(fillHis(fromSaid(letter, words), selfFacts(words)), words);
    asIs = { ...asIs, letter: written };
    const first = await gate({ text: sealLetter(written), state: temp, steps: [] as string[], usd: 0 as number | undefined }, messages.length);
    let kept = { check: first.check, removed: first.removed };
    if (first.unchecked) return { ...asIs, ...kept, usd: first.reply.usd ?? 0, unchecked: true, steps: first.reply.steps };
    let filled = await fill(first.reply, messages.length, hisWords(temp)), unchecked = false;
    // 填空改写过的信再核一次：它新写的话也可能是他没说过的。
    if (filled.text !== first.reply.text) {
      const again = await gate(filled, messages.length);
      kept = { check: again.check, removed: [...first.removed, ...again.removed] };
      unchecked = again.unchecked;
      filled = unchecked ? { ...filled, usd: again.reply.usd } : again.reply;
    }
    const own = ownLetter(filled.text), at = filled.text.indexOf("\u2063\u2063\u2063");
    if (!own) return { ...asIs, usd: filled.usd ?? 0 };
    return { ...kept, letter: `Subject: ${own.subject}\n\n${own.body}`, note: at > 0 ? filled.text.slice(0, at).trim() : "", usd: filled.usd ?? 0, unchecked, steps: filled.steps };
  } catch { return asIs; }
};

const same = (text: string, letter: string) => {
  const a = ownLetter(text), b = ownLetter(sealLetter(letter));
  return Boolean(a && b && a.subject === b.subject && a.body === b.body);
};

/** 出口那一道。settled 在、信还是改定的那一封：判断模型和填空模型都不再叫，用带来的结果；话上的代码核对照做。 */
export async function exitCheck<R extends Parameters<typeof noBlanks>[0] & Parameters<typeof gateReply>[0]>(reply: R, from: number, settled?: Settled, gate: typeof gateReply = gateReply, fill: typeof noBlanks = noBlanks) {
  const kept = settled && same(reply.text, settled.letter) ? settled : undefined;
  const judge = kept ? async () => ({ flagged: new Set<string>(), usd: 0, ok: !kept.unchecked }) : undefined;
  let { reply: out, blanks, unchecked, check, removed } = await gate(reply, from, judge);
  if (kept) check = [...new Set([...kept.check, ...check])];
  // 把关会把核不上的日期、钱数挖成空，所以去填空（no-blanks.ts）放在它后面；改过的信再过一次把关，它改出来的话也要核。
  if (!kept && !unchecked) {
    const before = out.text, next = await fill(out, from, hisWords(out.state));
    if (next.text === before) out = next;
    else {
      const again = await gate(next, from);
      ({ reply: out, blanks, unchecked, check } = again);
      removed = [...removed, ...again.removed];
    }
  }
  if (settled) {
    removed = [...new Set([...settled.removed, ...removed])];
    out = { ...out, steps: [...out.steps, ...settled.steps.filter((x) => !out.steps.includes(x))] };
  }
  return { reply: out, blanks, unchecked, check, removed };
}
