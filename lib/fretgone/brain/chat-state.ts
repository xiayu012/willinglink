// 一个人一件事只有一份记录：整段来往（chat-road.ts 每回整段带给 AI）。网页的在会话里，邮件的按往来存（due-step.ts mailFile），同一种样子。
// 这里管：存什么、怎么洗、旧对话和旧卷宗怎么接上、信改定后怎么记回去、老路要看卷宗时怎么从来往里算出来（fileFromChat）。
// 网页的存在浏览器里、每轮带上来，所以不可信：只留认得的角色和段落，长短和条数都有上限。
import { randomUUID } from "node:crypto";
import type { ModelMessage } from "ai";
import type { BrainState } from "./brain";
import { type CaseFile, cleanCaseFile, fileOf, LETTER, quoted, trimmed } from "./case-file";
import type { Court } from "./hands/photo-record";
import { letterInput, lettersWritten, sameLetter, typedInBoxes, withEdits } from "./letter-boxes";
import { unsealed } from "./own-letter";
import { cleanTold } from "./same-tongue";
import { ANSWERED, CAME, isNotice } from "./own-words";
import { wroteThemselves } from "./web-path";
import { LOOK } from "@/lib/fretgone/violation/photo-look";

/** asked：上一句只是打听，走了门口的短答（chat-road.ts），下一句直接进五步，不再过门口。seen：state.messages 里前多少条已经在来往里。后来补的话、固定回话、邮件里的回合，下一轮按它补进来。court：这件事走哪种法院证据册（hands/photo-record.ts）。 */
export type Chat = { messages: ModelMessage[]; seen: number; court?: Court; asked?: true };
/** 存一段往来要存的那几样。没有来往的（老路走出来的）存卷宗。 */
export type Kept = Partial<Pick<BrainState, "chat" | "matter" | "point" | "cid" | "turns" | "cost" | "told">>;
type Call = { type: "tool-call"; toolCallId: string; toolName: string; input: Record<string, unknown> };
type Result = { type: "tool-result"; toolCallId: string; toolName: string; output: { type: "text"; value: string } };
type Text = { type: "text"; text: string };

/** 一条他说的话（带着文件抄成的字）、一样查到的东西、一次调用的参数、整段来往。 */
const MOST_SAID = 24_000, MOST_FOUND = 12_000, MOST_ARGS = 12_000, MOST_ALL = 90_000, MOST_COUNT = 160;
const SEAL = /\u2063{3}\n([\s\S]*?)\n\u2063{2}(?!\u2063)/g;
/** 写信那次调用的结果：这封给他看了。 */
export const shownCall = '{"shown_to_them":true}';
/** 以前存下的，后面还带着请他核对的几句（listed_for_them_to_check），照样认。 */
export const isShown = (value: string) => value.startsWith(shownCall.slice(0, -1));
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
      if (typeof p.toolName !== "string" || !/^[a-z_]{2,40}$/.test(p.toolName) || !record(p.input) || (p.toolName !== "write_letter" && JSON.stringify(p.input).length > MOST_ARGS)) continue;
      used.add(p.toolCallId);
      calls.push({ type: "tool-call", toolCallId: p.toolCallId, toolName: p.toolName, input: p.toolName === "write_letter" ? letterInput(p.input) : p.input });
    }
    const text = words(m.content);
    if (text || calls.length) out.push({ role: "assistant", content: [...(text ? [{ type: "text", text } satisfies Text] : []), ...calls] });
    if (calls.length) out.push({ role: "tool", content: calls.map((c): Result => ({ type: "tool-result", toolCallId: c.toolCallId, toolName: c.toolName, output: { type: "text", value: results.get(c.toolCallId)! } })) });
  }
  return out;
}

/** 最近写的几封信永远留着：页面上框还在，他说“寄出去”就得找得到（2026-12-28：聊了十四回，信丢了，说寄没寄）。 */
const LETTERS_KEPT = 4;
/** 太长：头一句和最近几封信永远留着，从最早的回合起整回合地丢。只剩最近这一回合还太长，就只留他的话、信和最后的回话。 */
function shorter(list: ModelMessage[]): ModelMessage[] {
  const long = (x: ModelMessage[]) => x.length > MOST_COUNT || size(x) > MOST_ALL;
  if (!long(list)) return list;
  const [first, ...rest] = list, turns: ModelMessage[][] = [[]];
  for (const m of rest) { if (m.role === "user") turns.push([]); turns.at(-1)!.push(m); }
  const all = lettersWritten(list), ids = new Set(all.filter((x, i) => !all.slice(i + 1).some((y) => sameLetter(x, y))).slice(-LETTERS_KEPT).map((x) => x.id)), gone: ModelMessage[] = [];
  const letters = (from: ModelMessage[]) => from.flatMap((m): ModelMessage[] => {
    if ((m.role !== "assistant" && m.role !== "tool") || typeof m.content === "string") return [];
    const content = m.content.filter((p) => (p.type === "tool-call" || p.type === "tool-result") && ids.has(p.toolCallId));
    return content.length ? [{ ...m, content } as ModelMessage] : [];
  });
  while (turns.length > 1 && long([first, ...gone, ...turns.flat()])) gone.push(...letters(turns.shift()!));
  if (!long([first, ...gone, ...turns.flat()])) return [first, ...gone, ...turns.flat()];
  const last = turns[0], said = last.findLast((m) => m.role === "assistant" && words(m.content));
  return [first, ...gone, ...last.filter((m) => m.role === "user"), ...letters(last), ...(said ? [{ role: "assistant" as const, content: [{ type: "text" as const, text: words(said.content) }] }] : [])];
}

export function cleanChat(raw: unknown): Chat | undefined {
  if (!record(raw) || !Array.isArray(raw.messages)) return undefined;
  const all = withEdits(tidy(raw.messages.slice(0, 1000)), raw.edits), from = all.findIndex((m) => m.role === "user");
  if (from < 0) return undefined;
  const court = cleanCaseFile({ point: "x", entries: [], court: raw.court })?.court;
  return { ...(court ? { court } : {}), ...(raw.asked === true ? { asked: true as const } : {}), messages: shorter(all.slice(from)), seen: Number.isInteger(raw.seen) && Number(raw.seen) > 0 ? Number(raw.seen) : 0 };
}

/** 信照着它写信时的样子放：以后“把那封寄出去”、核信、算卷宗都从 write_letter 里找信，只认这一种样子。 */
const asLetter = (letter: string): Call => ({ type: "tool-call", toolCallId: `said_${randomUUID()}`, toolName: "write_letter", input: { to: "", subject: /^Subject:[ \t]*([^\n]*)/.exec(letter)?.[1] ?? "", text: letter.replace(/^Subject:[^\n]*\n+/, "") } });
const lettered = (calls: Call[]): ModelMessage[] => (calls.length ? [{ role: "assistant", content: calls }, { role: "tool", content: calls.map((c): Result => ({ type: "tool-result", toolCallId: c.toolCallId, toolName: c.toolName, output: { type: "text", value: shownCall } })) }] : []);
/** 屏幕上说过的话，变成来往里的一条条。 */
const spoken = (messages: BrainState["messages"]): ModelMessage[] => messages.flatMap((m): ModelMessage[] => {
  const shown = String(m.content ?? "");
  if (m.role === "user") { const text = wroteThemselves(shown).trim(); return text ? [{ role: "user", content: text }] : []; }
  if (m.role !== "assistant") return [];
  const calls = [...shown.matchAll(SEAL)].map((x) => asLetter(x[1].trim())), text = unsealed(shown.replace(SEAL, "")).replace(/\n{3,}/g, "\n\n").trim();
  return [
    ...lettered(calls),
    ...(text ? [{ role: "assistant" as const, content: [{ type: "text" as const, text }] }] : []),
  ];
});

/** 卷宗里的一段，去掉头一行和引号，只剩话本身。 */
const inside = (entry: string) => entry.slice(entry.indexOf("\n") + 1).replace(/^"""\n|\n"""$/g, "").trim();
const FILE_HEAD = "The file on this matter.", POINT_HEAD = "The turning point: ";
const flat = (t: string) => t.replace(/\s+/g, " ");
/** 换路以前的对话：说过的话照原样接上，卷宗里话里没有的（查到的事实、文件、关键点）放在最前面，一样不丢。 */
function opening(before: BrainState, file: CaseFile | undefined): ModelMessage[] {
  let talk = spoken(before.messages);
  if (!file) return talk;
  // 他头一次说的那段留在卷宗里（最前面那条永远不丢），话里那一份就不再要。
  const post = file.entries[0]?.startsWith(CAME) ? file.entries[0] : "", head = words(talk[0]?.content);
  if (post && talk[0]?.role === "user" && flat(post).includes(flat(head))) talk = talk.slice(1);
  const said = flat(talk.map((m) => [words(m.content), ...parts(m.content).flatMap((p) => (p.type === "tool-call" && record(p.input) ? [`Subject: ${p.input.subject} ${p.input.text}`] : []))].join("\n")).join("\n"));
  const extra = file.entries.filter((e) => e === post || !said.includes(flat(inside(e))));
  return [{ role: "user", content: [FILE_HEAD, ...(file.point ? [`${POINT_HEAD}${file.point}`] : []), ...extra].join("\n\n") }, ...talk];
}

/** 整段来往写成一份记录，给一步一步的那条路看（chat-road.ts）：谁说了什么、查到什么、写过什么，照先后。 */
export function recordOf(list: ModelMessage[]): string {
  const out = list.flatMap((m): string[] => {
    if (m.role === "user") { const text = words(m.content), day = dayOf(text), said = asSaid(text), more = /\n\n((?:What it turns on|What was decided): [\s\S]*)$/.exec(text)?.[1]; return [text.startsWith(FILE_HEAD) ? text : `They wrote${day ? ` on ${day}` : ""}:\n${quoted(said)}`, ...(more ? [more] : [])]; }
    if (m.role === "tool") return m.content.flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && !isShown(p.output.value) && p.toolName !== "fill_form" ? [`From ${p.toolName}: ${p.output.value.slice(0, 1200)}`] : []));
    if (m.role !== "assistant") return [];
    return [...parts(m.content).flatMap((p) => (p.type !== "tool-call" || !record(p.input) ? [] : p.toolName === "write_letter" ? [`Letter we wrote for them, to ${p.input.to || "someone"}${p.input.edited_by_them ? `, since changed by them. Their own words in it: ${String(p.input.edited_by_them)}` : ""}${p.input.typed_address ? `. They typed this address on it: ${String(p.input.typed_address)}` : ""}:\n${quoted(`Subject: ${p.input.subject}\n\n${p.input.text}`)}`] : p.toolName === "fill_form" ? [`Paper we filled in for them (${String(p.input.form)}):\n${JSON.stringify(p.input.facts)}`] : [])), ...(words(m.content) ? [`We told them:\n${quoted(words(m.content))}`] : [])];
  });
  return out.length ? `The record of this matter so far.\n\n${out.join("\n\n")}` : "";
}

/** 从旧卷宗接上的那一段，拆回一条条。 */
const inFileHead = (text: string) => text.slice(FILE_HEAD.length).trim().split(/\n\n(?=(?:Came in:|Found:|Letter written for them[^\n]*|Added after your reply:)\n)/);
/** 来往里他那一条，去掉代码垫在前后的日期、州、照片那句和关键点，只剩他的话。 */
const asSaid = (text: string) => (/^Today: [\d-]+\./.test(text) ? text.replace(/^Today: [\d-]+\.(?:\n[^\n]+)?\n\n/, "").replace(/\n\n(?:What it turns on|What was decided): [\s\S]*$/, "").replace(`\n\n${LOOK}`, "") : text);
const dayOf = (text: string) => /^Today: ([\d-]+)\./.exec(text)?.[1];
/** 来往里他每次说的话，和说的那天。对方的回信、系统通知、旧卷宗那一段（没记日子）不在内。 */
export const saidByDay = (state: BrainState): { day?: string; text: string }[] => (state.chat?.messages ?? []).flatMap((m) => {
  // 他在信框里改的字也是他自己写的。
  if (m.role === "assistant") return typedInBoxes([m]).map((text) => ({ text }));
  if (m.role !== "user") return [];
  const whole = words(m.content), text = asSaid(whole);
  return whole.startsWith(FILE_HEAD) || text.startsWith(ANSWERED) || isNotice(text) ? [] : [{ day: dayOf(whole), text }];
});
/** 以前给他写过的信，给校信的和判断模型看：哪天、给谁、什么主题。正文不给，不然以前信里编的事会拿自己当证据。
 *  这一回合正在写的那封不算：回话已经接在后面的（出口那一道），最后一次他说话以后的就是它。 */
export function earlierLetters(state: BrainState | undefined): string {
  if (!state) return "";
  type Written = { day?: string; to?: string; subject?: string; text?: string };
  const inFile = (text: string): Written[] => [...text.matchAll(/^Letter written for them[^\n]*\n"{3}\n([\s\S]*?)\n"{3}$/gm)].map(([, x]) => ({ subject: /^Subject:[ \t]*([^\n]*)/.exec(x)?.[1], text: x.replace(/^Subject:[^\n]*\n+/, "") }));
  let all: Written[] = [], before = 0, day: string | undefined;
  if (state.chat) for (const m of state.chat.messages) {
    if (m.role === "user") { const text = words(m.content); before = all.length; day = dayOf(text); if (text.startsWith(FILE_HEAD)) all.push(...inFile(text)); }
    else if (m.role === "assistant" && typeof m.content !== "string") for (const p of m.content) if (p.type === "tool-call" && p.toolName === "write_letter") all.push({ ...(p.input as Written), day });
  } else for (const e of fileOf(state)?.entries ?? []) { if (e.startsWith(CAME)) before = all.length; all.push(...inFile(e)); }
  if (state.chat ? state.chat.seen >= state.messages.length && state.messages.length > 0 : state.messages.at(-1)?.role === "assistant") all = all.slice(0, before);
  // 收信人没记下的，看信头那一行。
  const lines = all.filter((x) => x.text).map((x) => `- ${[x.day, `to ${flat(x.to || /^[ \t]*(?:to|dear|attn|attention)\b[ \t:.]*([^\n]*?)[ \t:,]*$/im.exec(x.text!)?.[1] || "someone").trim().slice(0, 200)}`, `subject "${flat(x.subject ?? "").trim().slice(0, 200)}"`].filter(Boolean).join(", ")}`);
  return lines.length ? `Letters written for them earlier in this conversation. Whether one was sent is only what they say:\n${[...new Set(lines)].slice(-20).join("\n")}` : "";
}
/** 卷宗不另存，要看时从来往里算：他的话、查到的、写的信，一段不差地排成老样子。老路、把关和“再想一下”看的是它。 */
export function fileFromChat(state: BrainState): CaseFile | undefined {
  const entries: string[] = [];
  let point = state.point ?? "", found: string[] = [];
  const put = () => { if (found.length) entries.push(`Found:\n${found.slice(0, 8).join("\n")}`); found = []; };
  for (const m of chatOf(state)) {
    if (m.role === "user") {
      put();
      const text = words(m.content);
      if (!text.startsWith(FILE_HEAD)) { entries.push(`${CAME}${quoted(asSaid(text).slice(0, 8000))}`); continue; }
      const old = inFileHead(text);
      if (old[0].startsWith(POINT_HEAD)) { const was = old.shift()!.slice(POINT_HEAD.length); point ||= was; }
      entries.push(...old.filter(Boolean));
    } else if (m.role === "tool") for (const p of m.content) {
      if (p.type === "tool-result" && p.output.type === "text" && !isShown(p.output.value) && !p.output.value.startsWith('{"error"')) found.push(`- ${p.output.value.slice(0, 400)}`);
    } else if (m.role === "assistant" && typeof m.content !== "string") for (const p of m.content) {
      if (p.type !== "tool-call" || p.toolName !== "write_letter") continue;
      put();
      const { subject = "", text = "" } = p.input as { subject?: string; text?: string };
      if (text) entries.push(`${LETTER}${quoted(`Subject: ${subject}\n\n${text}`)}`);
    }
  }
  put();
  return point || entries.length ? trimmed({ ...(state.chat?.court ? { court: state.chat.court } : {}), point, entries }) : undefined;
}

/** 存邮件往来：有来往存来往，没有的存卷宗。cid 一起存：以后才认得出“以前聊过的”里哪几条就是这一件；第几回合也存，每步的记录（call-log.ts）才不会封封都是第 1 回合。 */
export const keptOf = ({ chat, matter, point, cid, turns, cost, told }: BrainState): Kept => ({ ...(chat ? { chat, point, cid, turns, cost } : { matter, cid, turns, cost }), ...(told ? { told } : {}) });
/** 读回来。以前存的是一份光卷宗，照样认。来往里的都算看过了，这一轮的会话从空的开始。 */
export function cleanKept(raw: unknown): Kept | undefined {
  if (!record(raw)) return undefined;
  const count = { ...(typeof raw.cid === "string" && /^[a-f0-9]{12}$/.test(raw.cid) ? { cid: raw.cid } : {}), ...(Number(raw.turns) ? { turns: Number(raw.turns) } : {}), ...(Number(raw.cost) ? { cost: Number(raw.cost) } : {}), ...((told) => (told ? { told } : {}))(cleanTold(raw.told)) }, chat = cleanChat(raw.chat);
  if (chat) return { ...count, chat: { ...chat, seen: 0 }, ...(typeof raw.point === "string" && raw.point ? { point: raw.point.slice(0, 1500) } : {}) };
  const matter = cleanCaseFile(raw.matter ?? raw);
  return matter && { ...count, matter };
}

/** 这一回之前的整段来往。第一次来是空的。 */
export function chatOf(before: BrainState | undefined): ModelMessage[] {
  if (!before) return [];
  const list = before.chat ? [...before.chat.messages, ...spoken(before.messages.slice(before.chat.seen))] : opening(before, fileOf(before));
  return cleanChat({ messages: list })?.messages ?? [];
}

type Reply = { text: string; state: BrainState; steps: string[]; send?: { letter?: string; also?: { letter?: string }[] } };
/** 这一回的回话和信全部改定以后才记：信照他看到的那封记回 write_letter，话也只记他看到的那些。
 *  不然下一回它看到的还是改之前的信，会把删掉的那句又当真（2026-12-28 外墙板那封）。 */
export function keepFinal<R extends Reply>(reply: R): R {
  const chat = reply.state.chat;
  if (!chat) return reply;
  // 这一回不是聊天那条路答的（没走成、开发好了的通知）：屏幕上说的照样接进来。邮件的会话不另存，不接就没了。
  if (!reply.steps.includes("chat-road")) return { ...reply, state: { ...reply.state, chat: cleanChat({ ...chat, messages: chatOf(reply.state), seen: reply.state.messages.length }) } };
  const letters = [...reply.text.matchAll(SEAL)].map((m) => m[1].trim()), parted = (final: string) => { const subject = /^Subject:[ \t]*([^\n]*)/.exec(final)?.[1]; return { ...(subject === undefined ? {} : { subject }), text: final.replace(/^Subject:[^\n]*\n+/, "") }; };
  const at = chat.messages.findLastIndex((m) => m.role === "user"), old = chat.messages.slice(0, at + 1);
  const before = flat(JSON.stringify(old));
  // 没写成的那次（漏填了格子）没有信，不占位子。
  const shown = new Set(chat.messages.slice(at + 1).flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && isShown(p.output.value) ? [p.toolCallId] : [])));
  const turn = chat.messages.slice(at + 1).flatMap((m): ModelMessage[] => {
    if (m.role !== "assistant" || typeof m.content === "string") return m.role === "assistant" ? [] : [m];
    const calls = m.content.filter((p): p is Call => p.type === "tool-call").map((p) => {
      const final = p.toolName === "write_letter" && shown.has(p.toolCallId) ? letters.shift() : undefined;
      if (final === undefined) return p;
      return { ...p, input: { ...p.input, ...parted(final) } };
    });
    return calls.length ? [{ role: "assistant", content: calls }] : [];
  });
  // 上一回那封又摆出来寄的：还是那一封，把关改了字就写回去；他自己改过的一个字不动。
  const back = [reply.send, ...(reply.send?.also ?? [])].flatMap((x) => (x?.letter ? [x.letter] : []));
  const again = lettersWritten(old).filter((x) => back.includes(x.id)), finals = new Map(letters.splice(Math.max(0, letters.length - again.length), again.length).map((x, i) => [again[i].id, x]));
  const past = old.map((m) => (m.role !== "assistant" || typeof m.content === "string" ? m : { ...m, content: m.content.map((p) => { const final = p.type === "tool-call" ? finals.get(p.toolCallId) : undefined; return p.type === "tool-call" && final !== undefined && !(p.input as { edited_by_them?: string }).edited_by_them ? { ...p, input: { ...(p.input as object), ...parted(final) } } : p; }) }));
  // 代码照表出的信：照它写信时的样子补进来往，下一回才找得到、寄得出。
  const more = letters.filter((x) => !before.includes(flat(JSON.stringify(x.replace(/^Subject:[^\n]*\n+/, "")).slice(1, -1)))).map(asLetter);
  const said = reply.text.replace(SEAL, "").replace(/\n{3,}/g, "\n\n").trim();
  const messages: ModelMessage[] = [...past, ...turn, ...lettered(more), ...(said ? [{ role: "assistant" as const, content: [{ type: "text" as const, text: said }] }] : [])];
  return { ...reply, state: { ...reply.state, chat: cleanChat({ ...chat, messages, seen: reply.state.messages.length }) } };
}
