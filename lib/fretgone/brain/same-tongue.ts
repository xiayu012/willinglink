// 回话里代码添的那几句，跟 AI 说的是同一种话、同一个称呼（2026-12-28：日文回话后面跟着中文，西班牙文后面跟着英文，同一条里又是“你”又是“您”）。
// 中文、英文代码自己有；别的语言由小模型把那几句一次翻好，记在会话里，以后同一句不再翻。翻不成就留英文。信和给法院的材料一个字不动。
import { spokenIn } from "@/workers/gmail/talk-language.mjs";
import type { BrainState } from "./brain";
import { HELPER_MODEL } from "./engine";
import { gateway } from "./gateway";
import { isPleading } from "./own-letter";

const LETTER = /(\u2063{3}\n[\s\S]*?\n\u2063{2}(?!\u2063))/;
const MOST_KEPT = 12;
const casual = (spoken: string) => spoken.includes("你") && !spoken.includes("您");
const soft = (t: string) => t.replace(/您/g, "你");
/** 翻过去以后必须原样还在的：邮箱、网址、电话和数字、YES、方括号里的空。 */
const fixed = (t: string) => t.match(/[\w.+%-]+@[\w-]+(?:\.[\w-]+)+|https?:\/\/[^\s)]+|\bYES\b|\d+(?:[-.,/]\d+)*|\[[^\]\n]+\]/g) ?? [];
const good = (from: string, to: unknown): to is string => typeof to === "string" && to.trim().length > from.length * 0.2 && to.length < from.length * 4 && fixed(from).every((x) => to.includes(x));

/** 这句固定话以前说过没有：换了称呼、翻成别的语言的也认。 */
export function toldBefore(state: Pick<BrainState, "messages" | "told" | "chat"> | undefined, line: string): boolean {
  if (!state) return false;
  const talk = soft([...state.messages.filter((m) => m.role === "assistant").map((m) => String(m.content ?? "")), JSON.stringify(state.chat?.messages ?? "")].join("\n"));
  return talk.includes(soft(line)) || Object.keys(state.told ?? {}).some((k) => soft(k).includes(soft(line)));
}

export const TRANSLATE = (language: string) => `Translate each string in this list into ${language}, the way a person would say it. Keep email addresses, links, numbers, dates, the word YES, anything in square brackets and anything in quotation marks exactly as they are. Return only a JSON list of strings, in the same order.`;

type Reply = { text: string; state: BrainState; steps: string[]; usd: number };
/** spoken：AI 这一回自己说的。asIs：原样给他的材料，不翻。 */
export async function sameTongue<R extends Reply>(reply: R, spoken: string, asIs = "", call: typeof gateway = gateway): Promise<R> {
  const lang = spokenIn(spoken);
  if (!lang || isPleading(reply.text)) return reply;
  const talk = reply.text.split(LETTER).filter((_, i) => i % 2 === 0).join("\n\n");
  const odd = [...new Set(talk.split(/\n{2,}/).map((p) => p.trim()))].filter((p) => p.length > 20 && !spoken.includes(p) && !asIs.includes(p) && ["en", "zh"].includes(spokenIn(p)) && spokenIn(p) !== lang);
  const told: Record<string, string> = Object.fromEntries(odd.flatMap((p) => (reply.state.told?.[p] ? [[p, reply.state.told[p]]] : [])));
  const left = odd.filter((p) => !told[p]).slice(0, 10);
  let usd = 0;
  if (left.length) {
    const got = await call({ why: "same tongue", system: "", note: "", messages: [{ role: "user", content: `${TRANSLATE(new Intl.DisplayNames(["en"], { type: "language" }).of(lang) ?? lang)}\n\n${JSON.stringify(left)}` }], tools: [], model: HELPER_MODEL, timeout: 15_000, maxTokens: 3000 }).catch(() => null);
    usd = got?.usd ?? 0;
    let list: unknown[] = [];
    try { const x = JSON.parse(/\[[\s\S]*\]/.exec(String(got?.message.content ?? ""))?.[0] ?? "[]"); if (Array.isArray(x)) list = x; } catch {}
    if (list.length === left.length) left.forEach((p, i) => { const to = list[i]; if (good(p, to)) told[p] = to.trim(); });
  }
  const swaps = Object.entries(told), you = lang === "zh" && casual(spoken);
  if (!swaps.length && !you) return usd ? { ...reply, usd: reply.usd + usd } : reply;
  const change = (t: string) => t.split(LETTER).map((x, i) => (i % 2 ? x : swaps.reduce((all, [from, to]) => all.split(from).join(to), you ? soft(x) : x))).join("");
  const last = reply.state.messages.at(-1), messages = last?.role === "assistant" ? [...reply.state.messages.slice(0, -1), { ...last, content: change(String(last.content ?? "")) }] : reply.state.messages;
  const kept = { ...reply.state.told, ...told };
  return { ...reply, text: change(reply.text), usd: reply.usd + usd, steps: swaps.length ? [...reply.steps, `same-tongue:${lang}:${swaps.length}`] : reply.steps, state: { ...reply.state, messages, ...(swaps.length ? { told: Object.fromEntries(Object.entries(kept).slice(-MOST_KEPT)) } : {}) } };
}
/** 从浏览器带上来的，洗一遍。 */
export function cleanTold(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const list = Object.entries(raw).filter((x): x is [string, string] => x[0].length <= 1500 && typeof x[1] === "string" && x[1].length <= 3000 && good(x[0], x[1])).slice(-MOST_KEPT);
  return list.length ? Object.fromEntries(list) : undefined;
}
