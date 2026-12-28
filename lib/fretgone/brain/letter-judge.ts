// 信出口把关里“他说过没有”这一问（2026-12-24 电脑串试出：词面比对 41 句对 30，判断模型对 41）。
// 一封回话的句子和疑点（letter-gate.ts Doubt）一次问完（judge.ts）。Q 是 jimmy 批过的原句，改动要先问他。
import { today } from "./case-file";
import { judge } from "./judge";
import { type Doubt, doubtKey } from "./letter-gate";

const Q = "This sentence claims that something already happened, or claims a fact about the person, that they did not say and that does not follow from what they said. A request, a wish, a promise, an acknowledgement or a statement of law is not such a claim.";
/** 疑点的问话：证据一句，别的共用一句；日期多说一句，信里给对方定的期限不算。 */
const doubtQ = ({ kind, what }: Doubt) => kind === "evidence"
  ? `This sentence says that the person has "${what}" or can provide it. They did not say so, and it does not follow from what they said.`
  : `The person did not give the ${kind} "${what}", and it does not follow from what they said${kind === "date" ? " and the day they said it. A date the letter sets for an answer is not such a date" : ""}.`;

/** ok 为 false：没核对成，信照出，要告诉他没核对过。unsaid：他没说过的疑点（doubtKey）。 */
export type Verdict = { flagged: Set<string>; unsaid?: Set<string>; usd: number; ok: boolean };
type Extra = { doubts?: Doubt[]; /** 以前写过的信（chat-state.ts earlierLetters）。 */ earlier?: string; now?: Date };

export async function judgeSentences(said: string, list: string[], { doubts = [], earlier = "", now = new Date(), ...opts }: Extra & Parameters<typeof judge>[2] = {}): Promise<Verdict> {
  const asked = (s: string, q: string) => `Sentence in a letter written for them: "${s}"\n${q}`;
  const { p, usd } = await judge(`${today(now.getTime())}What the person said:\n${said}${earlier && `\n\n${earlier}`}`, [...list.map((s) => asked(s, Q)), ...doubts.map((d) => asked(d.sentence, doubtQ(d)))], opts);
  const yes = (i: number) => p !== null && p[i] >= 0.5;
  return { flagged: new Set(list.filter((_, i) => yes(i))), unsaid: new Set(doubts.filter((_, i) => yes(list.length + i)).map(doubtKey)), usd, ok: p !== null };
}
