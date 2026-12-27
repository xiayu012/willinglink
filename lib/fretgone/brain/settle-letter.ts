// 先把信改定，再开口（2026-12-27 通读代码发现：原来说完话代码才核信、填空，回话里就叫用户去补已经填掉的空、去改信里的错）。
// 核对和填空用的还是出口那两道（web-path.ts gateReply、no-blanks.ts）；出口照样再过一遍，那时已经没东西可改。
import type { BrainState } from "./brain";
import { noBlanks } from "./no-blanks";
import { ownLetter, sealLetter } from "./own-letter";
import { gateReply, hisWords } from "./web-path";

export type Settled = { letter: string; /** 拿掉了什么，要告诉他的那几句。 */ note: string; usd: number };
export type Settle = (letter: string) => Promise<Settled>;

/** state：这一轮之前的对话；said：他这次说的话。改不成就用原来那封。 */
export const settler = (state: BrainState | undefined, said: string, gate: typeof gateReply = gateReply, fill: typeof noBlanks = noBlanks): Settle => async (letter) => {
  const asIs = { letter, note: "", usd: 0 };
  try {
    const messages = [...(state?.messages ?? []), { role: "user" as const, content: said }];
    const temp: BrainState = { ...(state ?? { drafts: [] }), messages };
    const first = await gate({ text: sealLetter(letter), state: temp, steps: [] as string[], usd: 0 as number | undefined }, messages.length);
    if (first.unchecked) return { ...asIs, usd: first.reply.usd ?? 0 };
    const filled = await fill(first.reply, messages.length, hisWords(temp));
    const own = ownLetter(filled.text), at = filled.text.indexOf("\u2063\u2063\u2063");
    if (!own) return { ...asIs, usd: filled.usd ?? 0 };
    return { letter: `Subject: ${own.subject}\n\n${own.body}`, note: at > 0 ? filled.text.slice(0, at).trim() : "", usd: filled.usd ?? 0 };
  } catch { return asIs; }
};
