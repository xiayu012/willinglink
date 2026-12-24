// 信出口把关里“他说过没有”这一问（2026-12-24 电脑串试出：词面比对 41 句对 30，判断模型对 41）。
// 一封回话的句子一次问完（judge.ts）。下面两段给模型读的字是 jimmy 批过的原句，改动要先问他。
import { judge } from "./judge";

const Q = "This sentence claims that something already happened, or claims a fact about the person, that they did not say and that does not follow from what they said. A request, a wish, a promise, an acknowledgement or a statement of law is not such a claim.";

/** ok 为 false：没核对成，信照出，要告诉他没核对过。 */
export type Verdict = { flagged: Set<string>; usd: number; ok: boolean };

export async function judgeSentences(said: string, list: string[], opts: Parameters<typeof judge>[2] = {}): Promise<Verdict> {
  const { p, usd } = await judge(`What the person said:\n${said}`, list.map((s) => `Sentence in a letter written for them: "${s}"\n${Q}`), opts);
  return { flagged: new Set(p ? list.filter((_, i) => p[i] >= 0.5) : []), usd, ok: p !== null };
}
