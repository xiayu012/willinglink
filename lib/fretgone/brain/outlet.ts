// 回话出口问判断模型的几句话（2026-12-24 jimmy：只用在一个小点上是治标，认句子的地方都换成问它）。
// 下面带引号给模型读的字，改动要先问 jimmy。
import { split } from "./claimed";
import { judge } from "./judge";
import { letterOrHead } from "./letter-gate";

const DIDQ = "In this sentence the assistant says it has already sent something to someone, or that a letter is already written and ready.";
const LAWQ = "The statute text above does not support this sentence as written: it is about something else, says something different, or has a condition or exception that the sentence leaves out.";
const COURTQ = "This text is written to be filed with a court.";
const REDOQ = "This sentence talks about correcting, confirming or repeating an earlier answer.";
const CHAT = "Sentences from an assistant's replies to a homeowner.";

export type Ask = typeof judge;
export type Picked = { flagged: Set<string>; p: { s: string; p: number }[]; usd: number };

async function pick(ask: Ask, input: string, q: string, list: string[]): Promise<Picked> {
  const { p, usd } = await ask(input, list.map((s) => `Sentence: "${s}"\n${q}`));
  const got = p ? list.map((s, i) => ({ s, p: p[i] })).filter((x) => x.p >= 0.5) : [];
  return { flagged: new Set(got.map((x) => x.s)), p: got, usd };
}

export const pieces = (texts: string[]) => [...new Set(texts.flatMap(split).map((s) => s.trim()).filter(Boolean))];
/** 回话里信以外的部分：跟他聊天的话。 */
export function chatOf(text: string): string[] {
  const at = letterOrHead(text);
  return at ? [text.slice(0, at.start), text.slice(at.end)] : [text];
}

/** 哪句在说写好了、放进车了、发了。 */
export const askDid = (ask: Ask, list: string[]) => pick(ask, CHAT, DIDQ, list);
/** 哪句在讲更正、确认或重复上一版回答（只在这一轮打回重答过时问）。 */
export const askRedo = (ask: Ask, list: string[]) => pick(ask, CHAT, REDOQ, list);
/** 哪句法条说法和读到的条文对不上。现在只记不改。 */
export const askLaw = (ask: Ask, read: string, list: string[]) => pick(ask, `Statute text that was read:\n${read.slice(0, 100_000)}`, LAWQ, list);
/** 这封信是不是要交给法院的文书（jimmy 12-23 定不做答辩，不给发送框）。 */
export async function askCourt(ask: Ask, letter: string): Promise<{ court: boolean; usd: number }> {
  if (!letter) return { court: false, usd: 0 };
  const { p, usd } = await ask(letter, [COURTQ]);
  return { court: Boolean(p && p[0] >= 0.5), usd };
}
