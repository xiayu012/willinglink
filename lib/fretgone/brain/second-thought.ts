// 说完一句，再想一下，有要紧的才补一句（jimmy 2026-12-26：“说完一次消息，然后思考，然后再补充一句消息。如果觉得没问题，就不用补充”）。
// 回话已经显示完、存好以后才走，所以不耽误第一句；多数轮次什么都不补。是它自己再看一遍，不是另找一个模型挑错。
// 只做网页上自己开口说事的轮次（别人来信引起的不走）。FRETGONE_SECOND_THOUGHT=0 关掉。
import { generateText, jsonSchema, type ModelMessage, tool } from "ai";
import { fileOf } from "./case-file";
import { chatModel } from "./chat-model";
import { isShown } from "./chat-state";
import { unread } from "./cited";
import { deskTool } from "./desk";
import { ENGINE_MODEL, plain } from "./engine";
import { gateway } from "./gateway";
import { LETTER_TOOL } from "./hand-in";
import { letterAt } from "./own-letter";
import { GOAL, WHOLE_MATTER } from "./own-words";
import type { BrainState } from "./brain";

export const secondOn = () => process.env.FRETGONE_SECOND_THOUGHT !== "0";
const LOOK = "You have just sent the reply above. Look once more at the turning point, what was found, the letter and your reply. Most of the time nothing needs adding: then answer NOTHING. Only if something that changes what this person should do was missed or is wrong, say it to them in one or two sentences, in their language.";
export const LOOK_AGAIN = `${LOOK} Everything listed under what we can do for them is real, and your reply may already offer or have done it: do not speak of what we can or cannot do, and do not take anything back about it.`;
/** 聊天那条路没有“我们能办什么”那张单子，不提它；信旁边已经请他核对的几句也不用再说一遍。 */
export const LOOK_AGAIN_CHAT = `${LOOK} What is already listed beside the letter for them to check needs no second mention.`;

/** 说“没有了”也算不出声：只认整条就是这么一句的。 */
const NOTHING = /^[\s"'“”*().（）\[\]]*(?:nothing(?: (?:else|more|further|important))?(?: (?:to add|needs adding))?|none|no|n\/a|没有(?:了|别的了?|其他的?了?|要补充的了?)?|无)[\s"'“”*().。!！（）\[\]]*$/i;
const sentences = (t: string) => t.split(/(?<=[.!?。！？])\s*|\n+/).map((s) => s.trim()).filter(Boolean);
const same = (s: string) => s.replace(/[\s*#\-•\d.、,，]+/g, "").toLowerCase();
/** 说我们办不到、叫他别理刚才那句：补的话一律不许。手是代码给的，它这一眼看不全（2026-12-27 线上考试第 7 个：
 *  回话刚说可以替他发问收答复，补话说“我做不到联系董事和邻居，请忽略上面那个提议”）。宁可不补。 */
const DENIES = /(?:我|我们)[^。！？，,]{0,6}(?:做不到|办不到|无法|没法|没办法|没有办法|不能|帮不了|没有依据)|(?:忽略|无视|别理会|不要理会|撤回|收回|作废)[^。！？]{0,6}(?:上面|上述|刚才|前面|之前|那个|那条|提议)|请?不要依赖|\b(?:I|we)(?:['’]m| am| are|['’]re)? ?(?:cannot|can['’]?t|can not|unable|not able|don['’]t have|do not have|have no way|won['’]t be able)\b|\b(?:ignore|disregard)\b[^.!?]{0,30}\b(?:above|earlier|previous|offer|i said|we said)\b|\btake (?:that|it) back\b/i;
/** 回话里除了信的那部分。 */
const talkOf = (text: string) => { const at = letterAt(text); return (at ? `${text.slice(0, at[0])}${text.slice(at[1])}` : text).replace(/\u2063/g, "").trim(); };

/** 真要给人看的那一句：没话说是空的；长篇、说过的、带着没查到过的条号或期限的，都不发。 */
export function worthAdding(more: string, shown: string, sources: string): string {
  const said = new Set(sentences(shown).map(same));
  const text = sentences(more).filter((s) => !said.has(same(s))).join(" ").trim();
  if (!text || NOTHING.test(text) || NOTHING.test(more) || /\u2063|^subject:/im.test(more) || text.length > 500 || sentences(text).length > 3 || DENIES.test(more)) return "";
  return unread(text, sources).length ? "" : text;
}

/** 来往里的字：他说的、它说的、查到的、写过的信。它自己填给别的工具的参数不算材料。 */
const wordsIn = (list: ModelMessage[]) => list.flatMap((m) => (typeof m.content === "string" ? [m.content] : m.content.flatMap((p) => (p.type === "text" ? [p.text] : p.type === "tool-result" && p.output.type === "text" && !isShown(p.output.value) ? [p.output.value] : p.type === "tool-call" && p.toolName === "write_letter" ? [Object.values(p.input as object).join("\n")] : [])))).join("\n");

/** 聊天那条路：还是刚才答话的那个 AI、同一段来往（信是改定后的样子），只在最后加一句“再看一眼”。
 *  2026-12-28：以前另起一个只看卷宗摘要的，回话刚说从信里拿掉了一句，它跟着说“是我说错了”。 */
async function lookInChat(reply: { text: string }, chat: ModelMessage[], call: typeof gateway): Promise<{ more: string; raw: string; usd: number }> {
  let usd = 0;
  const { description, parameters } = deskTool(LETTER_TOOL).function;
  // 来往里有工具记录时工具单不能空着（接口拒收），只摆写信这一样，没有 execute：叫了也不办，那一回就算没话说。
  const tools = chat.some((m) => m.role === "tool") ? { write_letter: tool({ description, inputSchema: jsonSchema<Record<string, unknown>>(parameters as object) }) } : undefined;
  const model = chatModel({ call, why: "second thought", spent: (x) => { usd += x; }, again: () => false, timeout: () => 60_000 });
  const r = await generateText({ model, system: GOAL, messages: [...chat, { role: "user", content: LOOK_AGAIN_CHAT }], tools, maxRetries: 0 }).catch(() => null);
  const raw = plain(r?.text ?? "").trim();
  return { more: r?.toolCalls.length ? "" : worthAdding(raw, reply.text, wordsIn(chat)), raw, usd };
}

/** hands 是这一轮真在手边的几样（各一句）。回话整段给它看（代码接上的提议、提醒也在里面），不然它不知道已经说过、办过什么。 */
export async function secondThought(reply: { text: string; state: BrainState }, hands: string[] = [], call: typeof gateway = gateway): Promise<{ more: string; raw: string; usd: number }> {
  if (reply.state.chat) return lookInChat(reply, reply.state.chat.messages, call);
  const file = fileOf(reply.state);
  if (!file) return { more: "", raw: "", usd: 0 };
  const known = `The turning point: ${file.point}\n\n${file.entries.join("\n\n")}`, shown = talkOf(reply.text), can = ["Send the letter in the file for them once they say yes, and watch for the answer.", ...hands].map((x) => `- ${x}`).join("\n");
  const r = await call({ why: "second thought", system: WHOLE_MATTER, note: "", messages: [{ role: "user", content: `The file on this matter.\n\n${known}\n\nWhat we can do for them:\n${can}\n\nYour reply to them just now:\n"""\n${shown}\n"""\n\n${LOOK_AGAIN}` }], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 60_000, maxTokens: 8000 }).catch(() => null);
  const raw = plain(String(r?.message.content ?? "")).trim();
  return { more: worthAdding(raw, reply.text, `${known}\n${shown}`), raw, usd: r?.usd ?? 0 };
}

/** 补的那一句记进对话，下一轮从那里接进来往（chat-state.ts chatOf）。老路只看卷宗，所以卷宗里也记。 */
export function keepAdded(state: BrainState, more: string) {
  state.messages.push({ role: "assistant", content: more });
  if (state.matter) state.matter = { ...state.matter, entries: [...state.matter.entries, `Added after your reply:\n"""\n${more}\n"""`] };
}
