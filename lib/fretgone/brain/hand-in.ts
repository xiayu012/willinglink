// 话和信分开交（jimmy 2026-12-26 同意治本）。原来 AI 把对他说的话和要寄的信写在一段文字里，代码猜信到哪儿为止：
// 落款是“The Board of Directors”这种的猜不出来，“我又往您购物车里加了两样工具”就跟着信寄给了那位业主（手机走查，亚利桑那、伊州各一次）。
// 正路：AI 用 write_letter 交信（brain.ts），头尾由代码标死（own-letter.ts sealLetter）。
// 这里管没走正路的：信还是写在话里时，叫小模型用同一个工具把信交一遍，只拿它说的“到哪一行为止”，信的字一个不用它的，照原文切。
import { gateway, type GatewayMessage } from "./gateway";
import { HELPER_MODEL } from "./engine";
import { framed, letterAt, ownLetter, sealed, sealLetter } from "./own-letter";
import { SELF_LINE } from "./own-words";

/** 说明是 jimmy 2026-12-26 批准的原句，一个字不改。 */
export const LETTER_TOOL = { type: "function" as const, function: { name: "write_letter", description: "Write a letter for this person to check and send. Give who it goes to, the subject and the full text, in English.", parameters: { type: "object", properties: { to: { type: "string" }, subject: { type: "string" }, text: { type: "string" } }, required: ["to", "subject", "text"] } } };

type Handed = { to?: unknown; text?: unknown };
type Ask = (text: string) => Promise<{ args: Handed; usd: number } | null>;

const ask: Ask = async (text) => {
  const got = await gateway({ why: "hand in", system: "", note: "", messages: [{ role: "user", content: `${text}\n\n${SELF_LINE}` }], tools: [LETTER_TOOL], toolChoice: "write_letter", model: HELPER_MODEL, timeout: 25_000, maxTokens: 4000 }).catch(() => null);
  const call = got?.message.tool_calls?.[0];
  if (!got || !call) return null;
  try { return { args: JSON.parse(call.function.arguments || "{}") as Handed, usd: got.usd }; } catch { return { args: {}, usd: got.usd }; }
};

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** 小模型交上来的信，最后一行在原文的哪儿结束。从信头往后找；对不上是 -1。 */
export function endsAt(text: string, from: number, handed: string): number {
  const lines = handed.split("\n").map(plain).filter(Boolean);
  const mine = [...text.slice(from).matchAll(/^.*$/gm)].map((m) => ({ text: plain(m[0]), end: from + m.index + m[0].trimEnd().length })).filter((l) => l.text);
  // 十行里至少八行在原文里，才算它交的是这一封。
  const known = new Set(mine.map((l) => l.text));
  if (!lines.length || lines.filter((l) => known.has(l)).length < lines.length * 0.8) return -1;
  return mine.findLast((l) => l.text === lines.findLast((x) => known.has(x)))?.end ?? -1;
}

/** 回话里有信、又不是用工具交的：把头尾标死，信后面那几句留在话里。没认出来就照旧。from 是这一轮开始前会话里的条数。 */
export async function handIn<R extends { text: string; state: { messages: GatewayMessage[] }; steps: string[]; usd?: number }>(reply: R, from: number, model: Ask = ask): Promise<R> {
  if (process.env.FRETGONE_HAND_IN === "0" || sealed(reply.text) || framed(reply.text) || !ownLetter(reply.text)) return reply;
  // 法院、机关材料里夹着的那封不单独装框，不然后面的话会插进材料中间（case-file.ts）。
  if (reply.steps.includes("papers")) return reply;
  const got = await model(reply.text);
  const note = (step: string) => ({ ...reply, steps: [...reply.steps, step], usd: (reply.usd ?? 0) + (got?.usd ?? 0) });
  if (!got) return note("hand-in:failed");
  const seal = (t: string) => {
    const at = letterAt(t);
    const end = at ? endsAt(t, at[0], String(got.args.text ?? "")) : -1;
    if (!at || end <= at[0]) return t;
    return [t.slice(0, at[0]).trimEnd(), sealLetter(t.slice(at[0], end), String(got.args.to ?? "")), t.slice(end).trimStart()].filter(Boolean).join("\n\n");
  };
  const text = seal(reply.text);
  if (text === reply.text || !ownLetter(text)) return note("hand-in:not-placed");
  reply.state.messages = reply.state.messages.map((m, i) => (i >= from && m.role === "assistant" && typeof m.content === "string" && ownLetter(m.content) ? { ...m, content: seal(m.content) } : m));
  return { ...note("hand-in"), text };
}
