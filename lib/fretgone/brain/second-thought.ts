// 说完一句，再想一下，有要紧的才补一句（jimmy 2026-12-26：“说完一次消息，然后思考，然后再补充一句消息。如果觉得没问题，就不用补充”）。
// 回话已经显示完、存好以后才走，所以不耽误第一句；多数轮次什么都不补。是它自己再看一遍，不是另找一个模型挑错。
// 只做网页上自己开口说事的轮次（别人来信引起的不走）。FRETGONE_SECOND_THOUGHT=0 关掉。
import { unread } from "./cited";
import { ENGINE_MODEL, plain } from "./engine";
import { gateway } from "./gateway";
import { letterAt } from "./own-letter";
import { WHOLE_MATTER } from "./own-words";
import type { BrainState } from "./brain";

export const secondOn = () => process.env.FRETGONE_SECOND_THOUGHT !== "0";
export const LOOK_AGAIN = "You have just sent the reply above. Look once more at the turning point, what was found, the letter and your reply. Most of the time nothing needs adding: then answer NOTHING. Only if something that changes what this person should do was missed or is wrong, say it to them in one or two sentences, in their language. Reminders and sending letters are handled separately and really happen: do not speak of them.";

/** 说“没有了”也算不出声：只认整条就是这么一句的。 */
const NOTHING = /^[\s"'“”*().（）\[\]]*(?:nothing(?: (?:else|more|further|important))?(?: (?:to add|needs adding))?|none|no|n\/a|没有(?:了|别的了?|其他的?了?|要补充的了?)?|无)[\s"'“”*().。!！（）\[\]]*$/i;
const sentences = (t: string) => t.split(/(?<=[.!?。！？])\s*|\n+/).map((s) => s.trim()).filter(Boolean);
const same = (s: string) => s.replace(/[\s*#\-•\d.、,，]+/g, "").toLowerCase();
/** 回话里除了信的那部分。 */
const talkOf = (text: string) => { const at = letterAt(text); return (at ? `${text.slice(0, at[0])}${text.slice(at[1])}` : text).replace(/\u2063/g, "").trim(); };

/** 真要给人看的那一句：没话说是空的；长篇、说过的、带着没查到过的条号或期限的，都不发。 */
export function worthAdding(more: string, shown: string, sources: string): string {
  const said = new Set(sentences(shown).map(same));
  const text = sentences(more).filter((s) => !said.has(same(s))).join(" ").trim();
  if (!text || NOTHING.test(text) || NOTHING.test(more) || /\u2063|^subject:/im.test(more) || text.length > 500 || sentences(text).length > 3) return "";
  return unread(text, sources).length ? "" : text;
}

/** speech 是它自己说的那段。提醒设好了、信可以代寄这些是代码接在后面的，不给它看：2026-12-27 线上它看了以后说“这些我没有依据，请不要依赖”，把真办了的事收回了。 */
export async function secondThought(reply: { text: string; speech?: string; state: BrainState }, call: typeof gateway = gateway): Promise<{ more: string; raw: string; usd: number }> {
  const file = reply.state.matter;
  if (!file) return { more: "", raw: "", usd: 0 };
  const known = `The turning point: ${file.point}\n\n${file.entries.join("\n\n")}`, shown = reply.speech || talkOf(reply.text);
  const r = await call({ system: WHOLE_MATTER, note: "", messages: [{ role: "user", content: `The file on this matter.\n\n${known}\n\nYour reply to them just now:\n"""\n${shown}\n"""\n\n${LOOK_AGAIN}` }], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 60_000, maxTokens: 8000 }).catch(() => null);
  const raw = plain(String(r?.message.content ?? "")).trim();
  return { more: worthAdding(raw, reply.text, `${known}\n${shown}`), raw, usd: r?.usd ?? 0 };
}

/** 补的那一句记进对话和卷宗，下一轮接着它。 */
export function keepAdded(state: BrainState, more: string) {
  state.messages.push({ role: "assistant", content: more });
  if (state.matter) state.matter = { ...state.matter, entries: [...state.matter.entries, `Added after your reply:\n"""\n${more}\n"""`] };
}
