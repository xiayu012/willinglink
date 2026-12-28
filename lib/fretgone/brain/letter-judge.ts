// 信出口把关里“他说过没有”这一问（2026-12-24 电脑串试出：词面比对 41 句对 30，判断模型对 41）。
// 一封回话的句子和疑点（letter-gate.ts Doubt）一次问完（judge.ts）。Q 是 jimmy 批过的原句，改动要先问他。
import { today } from "./case-file";
import { judge } from "./judge";
import { type Doubt, doubtKey } from "./letter-gate";

const Q = "This sentence claims that something already happened, or claims a fact about the person, that they did not say and that does not follow from what they said. A request, a wish, a promise, an acknowledgement or a statement of law is not such a claim.";
/** 疑点的问话：证据一句，别的共用一句；日期多说一句，信里给对方定的期限不算。 */
const doubtQ = ({ kind, what }: Doubt) => kind === "evidence"
  ? `This sentence says that the person has "${what}" or can provide it. They did not say so, and it does not follow from what they said.`
  : kind === "dues" ? "This sentence says that the person stops or withholds their dues. They did not say so, and it does not follow from what they said."
  : `The person did not give the ${kind} "${what}", and it does not follow from what they said${kind === "date" ? " and the day they said it. A date the letter sets for an answer is not such a date" : ""}.`;

/** 他答“有，三张”，要连着我们问的那句才知道是什么；我们说的自己不算证据。 */
const BOTH = "The conversation. What our AI said is not evidence by itself; it only shows what the person's answers mean.";

/** ok 为 false：没核对成，信照出，要告诉他没核对过。unsaid：他没说过的疑点（doubtKey）。 */
export type Verdict = { flagged: Set<string>; unsaid?: Set<string>; usd: number; ok: boolean; /** also 里每一问的答案；没问成是空的。 */ also?: boolean[] };
type Extra = { doubts?: Doubt[]; /** 以前写过的信（chat-state.ts earlierLetters）。 */ earlier?: string; now?: Date; /** said 是两边的整段来往（chat-state.ts exchange）。 */ both?: boolean; /** 同一次里顺便问的别的是非题。 */ also?: string[] };

export async function judgeSentences(said: string, list: string[], { doubts = [], earlier = "", now = new Date(), both = false, also = [], ...opts }: Extra & Parameters<typeof judge>[2] = {}): Promise<Verdict> {
  const asked = (s: string, q: string) => `Sentence in a letter ${both ? "or court paper " : ""}written for them: "${s}"\n${q}`;
  const { p, usd } = await judge(`${today(now.getTime())}${both ? BOTH : "What the person said:"}\n${said}${earlier && `\n\n${earlier}`}`, [...list.map((s) => asked(s, Q)), ...doubts.map((d) => asked(d.sentence, doubtQ(d))), ...also], opts);
  const yes = (i: number) => p !== null && p[i] >= 0.5;
  return { flagged: new Set(list.filter((_, i) => yes(i))), unsaid: new Set(doubts.filter((_, i) => yes(list.length + i)).map(doubtKey)), usd, ok: p !== null, ...(also.length && p ? { also: also.map((_, i) => yes(list.length + doubts.length + i)) } : {}) };
}
