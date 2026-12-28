// 网页上的整段来往（chat-road.ts 每回整段带给 AI）：存什么、怎么洗、旧对话怎么接上、信改定后怎么记回去。
// 存在浏览器里、每轮带上来，所以不可信：只留认得的角色和段落，长短和条数都有上限。
import type { ModelMessage } from "ai";
import type { BrainState } from "./brain";
import type { CaseFile } from "./case-file";
import { fileOf } from "./case-file";
import { unsealed } from "./own-letter";
import { wroteThemselves } from "./web-path";

/** seen：state.messages 里前多少条已经在来往里。后来补的话、固定回话、邮件里的回合，下一轮按它补进来。 */
export type Chat = { messages: ModelMessage[]; seen: number };
type Call = { type: "tool-call"; toolCallId: string; toolName: string; input: Record<string, unknown> };
type Result = { type: "tool-result"; toolCallId: string; toolName: string; output: { type: "text"; value: string } };
type Text = { type: "text"; text: string };

/** 一条他说的话（带着文件抄成的字）、一样查到的东西、一次调用的参数、整段来往。 */
const MOST_SAID = 24_000, MOST_FOUND = 12_000, MOST_ARGS = 12_000, MOST_ALL = 90_000, MOST_COUNT = 160;
const record = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const size = (list: ModelMessage[]) => list.reduce((n, m) => n + JSON.stringify(m.content).length, 0);
const parts = (content: unknown): Record<string, unknown>[] => (typeof content === "string" ? [{ type: "text", text: content }] : Array.isArray(content) ? content.filter(record) : []);
const words = (content: unknown) => parts(content).filter((p) => p.type === "text" && typeof p.text === "string").map((p) => String(p.text)).join("\n\n").slice(0, MOST_SAID).trim();
const isId = (x: unknown): x is string => typeof x === "string" && /^[\w.:-]{1,100}$/.test(x);

/** 一条条洗：一次调用和它的结果成对才留，少了哪一半都会被模型接口拒收。 */
function tidy(raw: unknown[]): ModelMessage[] {
  const out: ModelMessage[] = [], used = new Set<string>();
  for (const [i, m] of raw.entries()) {
    if (!record(m)) continue;
    if (m.role === "user") { const text = words(m.content); if (text) out.push({ role: "user", content: text }); continue; }
    if (m.role !== "assistant") continue;
    const results = new Map<string, string>();
    for (const next of raw.slice(i + 1)) {
      if (!record(next) || next.role !== "tool") break;
      for (const p of parts(next.content)) {
        if (p.type !== "tool-result" || !isId(p.toolCallId) || !record(p.output)) continue;
        const v = p.output.value;
        results.set(p.toolCallId, (typeof v === "string" ? v : (JSON.stringify(v) ?? "")).slice(0, MOST_FOUND));
      }
    }
    const calls: Call[] = [];
    for (const p of parts(m.content)) {
      if (p.type !== "tool-call" || !isId(p.toolCallId) || used.has(p.toolCallId) || !results.has(p.toolCallId)) continue;
      if (typeof p.toolName !== "string" || !/^[a-z_]{2,40}$/.test(p.toolName) || !record(p.input) || JSON.stringify(p.input).length > MOST_ARGS) continue;
      used.add(p.toolCallId);
      calls.push({ type: "tool-call", toolCallId: p.toolCallId, toolName: p.toolName, input: p.input });
    }
    const text = words(m.content);
    if (text || calls.length) out.push({ role: "assistant", content: [...(text ? [{ type: "text", text } satisfies Text] : []), ...calls] });
    if (calls.length) out.push({ role: "tool", content: calls.map((c): Result => ({ type: "tool-result", toolCallId: c.toolCallId, toolName: c.toolName, output: { type: "text", value: results.get(c.toolCallId)! } })) });
  }
  return out;
}

/** 太长：头一句永远留着，从最早的回合起整回合地丢。只剩最近这一回合还太长，就只留他的话和最后的回话。 */
function shorter(list: ModelMessage[]): ModelMessage[] {
  const long = (x: ModelMessage[]) => x.length > MOST_COUNT || size(x) > MOST_ALL;
  if (!long(list)) return list;
  const [first, ...rest] = list, turns: ModelMessage[][] = [[]];
  for (const m of rest) { if (m.role === "user") turns.push([]); turns.at(-1)!.push(m); }
  while (turns.length > 1 && long([first, ...turns.flat()])) turns.shift();
  if (!long([first, ...turns.flat()])) return [first, ...turns.flat()];
  const last = turns[0], said = last.findLast((m) => m.role === "assistant" && words(m.content));
  return [first, ...last.filter((m) => m.role === "user"), ...(said ? [{ role: "assistant" as const, content: [{ type: "text" as const, text: words(said.content) }] }] : [])];
}

export function cleanChat(raw: unknown): Chat | undefined {
  if (!record(raw) || !Array.isArray(raw.messages)) return undefined;
  const all = tidy(raw.messages.slice(0, 1000)), from = all.findIndex((m) => m.role === "user");
  if (from < 0) return undefined;
  return { messages: shorter(all.slice(from)), seen: Number.isInteger(raw.seen) && Number(raw.seen) > 0 ? Number(raw.seen) : 0 };
}

/** 屏幕上说过的话，照原样变成来往里的一条条。 */
const spoken = (messages: BrainState["messages"]): ModelMessage[] => messages.flatMap((m): ModelMessage[] => {
  const text = m.role === "user" ? wroteThemselves(String(m.content ?? "")).trim() : m.role === "assistant" ? unsealed(String(m.content ?? "")).trim() : "";
  return !text ? [] : m.role === "user" ? [{ role: "user", content: text }] : [{ role: "assistant", content: [{ type: "text", text }] }];
});

/** 卷宗里的一段，去掉头一行和引号，只剩话本身。 */
const inside = (entry: string) => entry.slice(entry.indexOf("\n") + 1).replace(/^"""\n|\n"""$/g, "").trim();
const flat = (t: string) => t.replace(/\s+/g, " ");
/** 换路以前的对话：说过的话照原样接上，卷宗里话里没有的（查到的事实、文件、关键点）放在最前面，一样不丢。 */
function opening(before: BrainState, file: CaseFile | undefined): ModelMessage[] {
  const talk = spoken(before.messages), said = flat(talk.map((m) => words(m.content)).join("\n"));
  const extra = (file?.entries ?? []).filter((e) => !said.includes(flat(inside(e))));
  const head = file && (file.point || extra.length) ? ["The file on this matter.", ...(file.point ? [`The turning point: ${file.point}`] : []), ...extra].join("\n\n") : "";
  if (!head) return talk;
  return talk[0]?.role === "user" ? [{ role: "user", content: `${head}\n\n${words(talk[0].content)}` }, ...talk.slice(1)] : [{ role: "user", content: head }, ...talk];
}

/** 这一回之前的整段来往。第一次来是空的。 */
export function chatOf(before: BrainState | undefined): ModelMessage[] {
  if (!before) return [];
  const list = before.chat ? [...before.chat.messages, ...spoken(before.messages.slice(before.chat.seen))] : opening(before, fileOf(before));
  return cleanChat({ messages: list })?.messages ?? [];
}

const SEAL = /\u2063{3}\n([\s\S]*?)\n\u2063{2}(?!\u2063)/g;
type Reply = { text: string; state: BrainState; steps: string[] };
/** 这一回的回话和信全部改定以后才记：信照他看到的那封记回 write_letter，话也只记他看到的那些。
 *  不然下一回它看到的还是改之前的信，会把删掉的那句又当真（2026-12-28 外墙板那封）。 */
export function keepFinal<R extends Reply>(reply: R): R {
  const chat = reply.state.chat;
  if (!chat || !reply.steps.includes("chat-road")) return reply;
  const letters = [...reply.text.matchAll(SEAL)].map((m) => m[1].trim());
  const at = chat.messages.findLastIndex((m) => m.role === "user"), old = chat.messages.slice(0, at + 1);
  const before = flat(JSON.stringify(old));
  // 没写成的那次（漏填了格子）没有信，不占位子。
  const shown = new Set(chat.messages.slice(at + 1).flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && p.output.value.includes('"shown_to_them":true') ? [p.toolCallId] : [])));
  const turn = chat.messages.slice(at + 1).flatMap((m): ModelMessage[] => {
    if (m.role !== "assistant" || typeof m.content === "string") return m.role === "assistant" ? [] : [m];
    const calls = m.content.filter((p): p is Call => p.type === "tool-call").map((p) => {
      const final = p.toolName === "write_letter" && shown.has(p.toolCallId) ? letters.shift() : undefined;
      if (final === undefined) return p;
      const subject = /^Subject:[ \t]*([^\n]*)/.exec(final)?.[1];
      return { ...p, input: { ...p.input, ...(subject === undefined ? {} : { subject }), text: final.replace(/^Subject:[^\n]*\n+/, "") } };
    });
    return calls.length ? [{ role: "assistant", content: calls }] : [];
  });
  // 不是它这一回写的信（代码照表出的、上一回那封又摆出来寄的）：来往里没有的才补上。
  const more = letters.filter((x) => !before.includes(flat(JSON.stringify(x).slice(1, -1))));
  const said = [reply.text.replace(SEAL, "").replace(/\n{3,}/g, "\n\n").trim(), ...more].filter(Boolean).join("\n\n");
  const messages = [...old, ...turn, ...(said ? [{ role: "assistant" as const, content: [{ type: "text" as const, text: said }] }] : [])];
  return { ...reply, state: { ...reply.state, chat: cleanChat({ messages, seen: reply.state.messages.length }) } };
}
