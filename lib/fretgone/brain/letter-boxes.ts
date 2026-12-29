// 信框这一头的账（2026-12-28）：一段对话里写过的每封信各有一个框，他在框里改的字就是这封信的字。
// 改过的字由页面随来往带上来（state.chat.edits），写回当初那次 write_letter；按钮寄的、说“寄出去”寄的、AI 下一回看到的都是这一封。
// 页面和服务器都用，不引服务器的东西。页面带来的不可信：长短有上限，只认得到来往里真有的那几封信。
import type { ModelMessage } from "ai";
import type { SendAs } from "./things";
import { MOST_LETTER, ownLetter, ownLetters, type OwnLetter, sealLetter } from "./own-letter";

/** edited_by_them：他在框里改出来的那几句；typed_address：他在框里填的收信邮箱。AI 看得到，把关时算他自己说的。 */
export type Letter = { id: string; to: string; subject: string; text: string; edited_by_them?: string; typed_address?: string; /** 这封信用来开哪一样（things/），和它的编号。 */ starts?: string; ref?: string };
export type Edit = { subject?: string; text?: string; to?: string };
/** 页面上的一个框。 */
export type Box = OwnLetter & { id?: string; to?: string; at?: [number, number]; check?: string[]; unchecked?: boolean; watch?: true | "remind"; blanks?: number; /** 他在框里改过，字照他的。 */ edited?: boolean; /** 开的是哪一样、编号；sendAs 是服务器照它填的：从他自己邮箱发出去时代码加的标题和抄送（things/）。 */ starts?: string; ref?: string; sendAs?: SendAs };

const record = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const line = (x: unknown, most: number) => String(x ?? "").replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim().slice(0, most);
const flat = (x: unknown) => String(x ?? "").replace(/\s+/g, " ").trim().toLowerCase();
/** 看不见的字（信的头尾记号也在里面）一律去掉，不然能把别的话伪装成信。 */
const clean = (x: unknown) => String(x ?? "").replace(/\r\n?/g, "\n").replace(/[^\P{Cc}\n\t]|\p{Cf}/gu, "").trim().slice(0, MOST_LETTER);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
const MOST_EDITS = 2000;

/** 写信那次调用的参数洗成一个样子：有上限，不因为太长整封丢掉。 */
export function letterInput(x: Record<string, unknown>): Record<string, unknown> {
  const { text, subject, to, edited_by_them, typed_address, ...rest } = x;
  const more = JSON.stringify(rest).length < 2000 ? rest : {};
  return { ...more, to: line(to, 300), subject: line(subject, 200), text: String(text ?? "").slice(0, MOST_LETTER), ...(edited_by_them ? { edited_by_them: String(edited_by_them).slice(0, MOST_EDITS) } : {}), ...(typed_address ? { typed_address: line(typed_address, 300) } : {}) };
}

/** 来往里写过的信，从旧到新。 */
export const lettersWritten = (list: ModelMessage[]): Letter[] => list.flatMap((m) => (m.role === "assistant" && typeof m.content !== "string" ? m.content : [])).flatMap((p) => (p.type === "tool-call" && p.toolName === "write_letter" && record(p.input) ? [{ ...(letterInput(p.input) as Omit<Letter, "id">), id: p.toolCallId }] : []));
/** 一封信的全文，头一行是主题。 */
export const whole = (x: { subject?: string; text?: string }) => `Subject: ${String(x.subject ?? "").replace(/\s+/g, " ").trim().slice(0, 200)}\n\n${String(x.text ?? "").trim().replace(/^\s*subject:[^\n]*\n+/i, "").slice(0, MOST_LETTER)}`;
/** 同一封重写过的只留后写的那次。 */
export const sameLetter = (a: { subject?: string; to?: string }, b: { subject?: string; to?: string }) => flat(a.subject) === flat(b.subject) && flat(a.to) === flat(b.to);
export const latest = <L extends { subject?: string; to?: string }>(all: L[]): L[] => all.filter((x, i) => !all.slice(i + 1).some((y) => sameLetter(x, y)));

const pieces = (t: string) => t.split("\n").flatMap((l) => l.split(/(?<=[.!?。！？])[ \t]*/)).map((s) => s.trim()).filter(Boolean);
/** 他改过的写回这次调用；没改就原样。 */
export function withEdit(was: Record<string, unknown>, edit: Edit): Record<string, unknown> {
  const text = edit.text === undefined ? String(was.text ?? "") : clean(edit.text), subject = edit.subject === undefined ? String(was.subject ?? "") : line(edit.subject, 200);
  const typed = edit.to === undefined ? line(was.typed_address, 300) : [...new Set(edit.to.slice(0, 2000).match(MAIL) ?? [])].slice(0, 5).join(", ").toLowerCase();
  const next: Record<string, unknown> = { ...was, subject, text };
  delete next.typed_address;
  if (typed) next.typed_address = typed;
  if (text === was.text && subject === was.subject) return next;
  // 框里的信是收拾过的（补日期、去掉用不上的空）：那几处不算他改的。
  const shown = ownLetter(sealLetter(`Subject: ${was.subject}\n\n${was.text}`)), had = new Set(pieces([was.subject, was.text, shown?.subject, shown?.body].filter(Boolean).join("\n")));
  const now = pieces(`${subject}\n${text}`), before = new Set(String(was.edited_by_them ?? "").split("\n"));
  next.edited_by_them = [...new Set(now.filter((s) => before.has(s) || !had.has(s)))].join("\n").slice(0, MOST_EDITS) || "(took some lines out)";
  return next;
}

/** 页面带来的改动写回来往里的那几封。别的信、别的工具一概不动。 */
export function withEdits(list: ModelMessage[], raw: unknown): ModelMessage[] {
  if (!record(raw)) return list;
  const edits = new Map(Object.entries(raw).slice(0, 40).flatMap(([id, x]) => (record(x) ? [[id, Object.fromEntries((["subject", "text", "to"] as const).flatMap((k) => (typeof x[k] === "string" ? [[k, x[k]]] : []))) as Edit] as const] : [])));
  return list.map((m) => (m.role !== "assistant" || typeof m.content === "string" ? m : { ...m, content: m.content.map((p) => { const edit = p.type === "tool-call" && p.toolName === "write_letter" ? edits.get(p.toolCallId) : undefined; return edit && p.type === "tool-call" ? { ...p, input: withEdit(p.input as Record<string, unknown>, edit) } : p; }) }));
}

/** 他在信框里亲手写的：改过的句子、填的邮箱。 */
export const typedInBoxes = (list: ModelMessage[] | undefined): string[] => lettersWritten(list ?? []).flatMap((x) => [x.edited_by_them, x.typed_address]).filter((x): x is string => Boolean(x) && x !== "(took some lines out)");

type Reply = { text: string; steps?: string[]; send?: { letter?: string; also?: { letter?: string }[] }; state: { chat?: { messages: ModelMessage[] } } };
/** 回话里的每封信，对上来往里是哪一次写的。他改过的那封一个字不动，照来往里存的给。 */
export function lettersIn(reply: Reply): (Box & { at: [number, number] })[] {
  const list = reply.state.chat?.messages ?? [], from = list.findLastIndex((m) => m.role === "user") + 1;
  const all = lettersWritten(list), done = new Set(list.slice(from).flatMap((m) => (m.role === "tool" ? m.content : [])).flatMap((p) => (p.type === "tool-result" && p.output.type === "text" && p.output.value.includes('"shown_to_them":true') ? [p.toolCallId] : [])));
  const mine = lettersWritten(list.slice(from)).filter((x) => done.has(x.id)), found = ownLetters(reply.text, reply.steps?.includes("chat-road")), used = new Set<string>();
  const take = (x: Letter | undefined) => { if (x && !used.has(x.id)) { used.add(x.id); return x; } return undefined; };
  const words = (t: string) => flat(t.replace(/\u2063/g, "").replace(/^\s*Subject:[^\n]*\n+/i, ""));
  const sealed = reply.text.includes("\u2063\u2063\u2063");
  const calls = found.map((b) => take(sealed ? mine[b.n] : undefined) ?? take(all.findLast((x) => !used.has(x.id) && words(x.text) === words(reply.text.slice(...b.at)))));
  // 摆回来寄的那封，把关可能动过字：照他要寄的是哪封来认，它总在后面。
  const ids = [reply.send, ...(reply.send?.also ?? [])].map((x) => x?.letter), asked = all.filter((x) => ids.includes(x.id) && !used.has(x.id));
  for (let i = found.length - 1; i >= 0 && asked.length; i--) if (!calls[i]) calls[i] = take(asked.pop());
  return found.map(({ n: _, ...b }, i) => {
    const call = calls[i];
    return { ...b, ...(call ? { id: call.id, to: call.to } : {}), ...(call?.starts && call.ref ? { starts: call.starts, ref: call.ref } : {}), ...(call?.edited_by_them ? { subject: call.subject, body: call.text, edited: true } : {}) };
  });
}

/** 存在浏览器里的那几样，和信框有关的。own 是以前的样子：只有最后一封。 */
type Kept = { owns?: Box[]; own?: Box; edits?: Record<string, Edit>; state?: { chat?: { messages?: unknown } } };
export const boxKey = (b: Box) => b.id ?? `${b.subject}\n${b.body}`.slice(0, 200);
/** 页面上的框，从旧到新。以前存下的对话只有一个框，认回来往里最后那封，他改的字才寄得出去。 */
export function boxesOf(s: Kept): Box[] {
  if (s.owns) return s.owns;
  if (!s.own) return [];
  const list = s.state?.chat?.messages, last = Array.isArray(list) ? lettersWritten(list as ModelMessage[]).at(-1) : undefined;
  return [{ ...s.own, ...(last ? { id: last.id, to: last.to } : {}) }];
}
/** 这一回的信放进去：同一封换成新的，重写的顶掉旧的，别的照旧留着。他改过的字还在。 */
export function addBoxes(old: Box[], now: Box[], edits: Record<string, Edit> = {}): Box[] {
  const next = now.map((b) => { const was = old.find((x) => boxKey(x) === boxKey(b)); return was && edits[boxKey(b)] ? { ...b, subject: was.subject, body: was.body } : b; });
  return [...old.filter((x) => !next.some((b) => boxKey(b) === boxKey(x) || (b.to && sameLetter(b, x)))), ...next].slice(-12);
}
/** 随下一句话带上去的来往：框里改过的字放在旁边，服务器洗过再写回去。 */
export const withBoxEdits = <S extends { chat?: unknown }>(state: S | undefined, edits: Record<string, Edit> | undefined): S | undefined => (state?.chat && edits && Object.keys(edits).length ? { ...state, chat: { ...(state.chat as object), edits } } : state);
