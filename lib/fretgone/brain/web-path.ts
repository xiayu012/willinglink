// 网页聊天走哪条路（2026-12-24 起默认“减到底”：bare + 自己接着写 + 自写信框 + 信出口把关）。
// 回退：环境变量 FRETGONE_BARE=0 整个网页回原来的路；团队带 old 只让这一个请求走原来的路。邮件、短信不变。
import type { BrainState } from "./brain";
import { gateLetters, letterSentences } from "./letter-gate";
import { judgeSentences } from "./letter-judge";
import { personTurns } from "./own-words";
import { isPleading, letterSpan, letterWatch, ownLetter } from "./own-letter";
import { holdsLetter } from "./selfstep";

type Flags = { test?: unknown; old?: unknown; bare?: unknown; lite?: unknown; form?: unknown; slim?: unknown };

export function webBare(channel: string, team: boolean, body: Flags, env = process.env.FRETGONE_BARE): boolean {
  if (channel !== "web") return false;
  const trying = team && body.test === true;
  // 别的测试开关各走各的。
  if (trying && (body.lite === true || body.form === true || body.slim === true)) return false;
  if (team && body.old === true) return false;
  if (trying && body.bare === true) return true;
  return env !== "0";
}

/** 邮件读入走不走新路（只换目录和工具，见 brain.ts 的 leanMail；不开追问、自写信）。小区外的人不走。
 * 默认开（2026-12-24 三封仿真来信新旧各跑一遍，功能都找对了）。FRETGONE_EMAIL_BARE=0 整个关掉；团队测试带 old 走原来的路。 */
export function mailBare(channel: string, team: boolean, body: Flags & { outsider?: unknown }, env = process.env.FRETGONE_EMAIL_BARE): boolean {
  if (channel !== "email" || body.outsider === true || env === "0") return false;
  return !(team && body.old === true);
}

/** 要不要替他追加那一句：打招呼和短应答不追加；这段对话里已经出过信的不再追加；第一轮已经很久的不追加（整个请求有时限）。 */
export function maySelfstep(before: BrainState | undefined, words: string, spentMs: number): boolean {
  // 中文一个字顶好几个字母：二十来个字就能把事说清，按另一个门槛算。
  const enough = /[\u4e00-\u9fff]/.test(words) ? 12 : 40;
  if (words.trim().length < enough || spentMs > 120_000) return false;
  if (before?.drafts?.length) return false;
  return !before?.messages.some((m) => m.role === "assistant" && holdsLetter(String(m.content ?? "")));
}

/** 给用户看的：这封没核对过。 */
export const UNCHECKED = { en: "I could not check the facts in the letter below this time. Please read them over before you send it.", zh: "下面这封信里的事实这次没能核对，寄出前请您自己看一遍。" };

/** 把关时认的证据：他自己打的话和传的文件。代码替他说的那句、系统通知都不算。 */
export const hisWords = (state: BrainState) => personTurns(state.messages).map((m) => wroteThemselves(String(m.content ?? ""))).join("\n");

const MARK = "\nWhat they just wrote:\n";

/** 引用的上一封：行首带 ">" 的，和 “On … wrote:” 那一行。 */
const unquoted = (t: string) => t.split("\n").filter((l) => !/^[ \t]*>|^[ \t]*On .{5,120}wrote:[ \t]*$/.test(l)).join("\n");

/** 邮件那一条“用户消息”前面垫着我们发过的信和我们查到的情况（email-ai.mjs），那些不是他说的：
 *  只认往来里他写的几封和这次新写的。网页的话没有这个记号，原样。 */
export function wroteThemselves(content: string): string {
  const at = content.lastIndexOf(MARK);
  if (at < 0) return content;
  const earlier = content.slice(0, at).split("\n---\n").flatMap((part) => {
    const m = /(?:^|\n)They wrote \([^\n]*\):\n([\s\S]*)$/.exec(part);
    return m ? [m[1]] : [];
  });
  return [...earlier, unquoted(content.slice(at + MARK.length))].join("\n");
}

/** 来信里这次新写的部分：第一段是标题（email-ai.mjs 拼的），引用的旧信和签名不算。 */
export const newInMail = (text: string) => unquoted(text.split("\n\n").slice(1).join("\n\n").split(/\n[ \t]*On .{5,120}wrote:|\n-- ?\n|\n[ \t]*-{3,}[ \t]*Original Message/)[0]).replace(/^sent from my .*$/gim, "").trim();

/** 只是道谢、说收到了：不替他追加那一句。 */
export const onlyThanks = (t: string) => t.length < 200 && !/[?？]/.test(t) && /\b(thanks?|thank you|got it|received|sounds good|will do|perfect|great|ok(ay)?)\b|谢谢|收到|好的/i.test(t) && !/\b(but|still|again|however|need|want|can you|please)\b|但是|还是|帮我/i.test(t);

/** 信后面对他说的话：问他的、交代怎么寄的。不进信。 */
const TO_HIM = /[?？]["'”’）)*]*$|^[ \t*]*(?:before you|send (?:this|it)|attach|keep a|if you\b|note:|next\b|once you|let me know|one question\b)|\bthe letter\b|\bI['’]ll\b/i;

/** 署名那一段：信到这里为止，后面都是对他说的。 */
const SIGNED = /\[your name\]|^[ \t]*(?:sincerely|thank you|thanks|regards|best|respectfully)\b[,.]?[ \t]*(?:\n|$)/i;

/** 邮件里的自写信和剩下说给他的话：信要单独放在署名后面。网页认不出落款就当没有信；邮件里署名会落到信下面、也没有追踪编号
 *  （2026-12-24 上线后抽问：信只有主题行，没有称呼和落款），所以有主题行就从主题行认到末尾，末尾问他的话和交代除外。 */
export function mailLetter(text: string): { own?: { subject: string; body: string }; talk: string } {
  const tidy = (t: string) => t.replace(/^[ \t]*(```|>)[ \t]*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  // 法院答辩状不给信（own-letter.ts isPleading）。
  if (isPleading(text)) return { talk: text };
  const at = letterSpan(text), found = ownLetter(text);
  if (at && found) return { own: found, talk: tidy(`${text.slice(0, at.start)}${text.slice(at.end)}`) };
  const subject = /^[ \t>*]*subject\*{0,2}[ \t]*:\*{0,2}[ \t]*(.*?)\*{0,2}[ \t]*$/im.exec(text);
  // 没有主题行、落款只是姓名房号的（2026-12-24 上线抽问：“To the Board of Directors” 起头，前后用 --- 隔开）：从称呼行认起。
  const head = subject ?? /^[ \t>*]*(?:dear\b|to (?:the |my |\[))[^\n]{0,80}(?<![.!?])$/im.exec(text);
  if (!head) return { talk: text };
  let rest = text.slice(subject ? head.index + head[0].length : head.index).trim();
  let tail = "";
  const rule = subject ? null : /\n[ \t]*-{3,}[ \t]*(?=\n|$)/.exec(rest);
  if (rule) [rest, tail] = [rest.slice(0, rule.index), rest.slice(rule.index + rule[0].length)];
  const parts = rest.split(/\n[ \t]*\n|\n[ \t]*-{3,}[ \t]*\n/);
  const signed = parts.findIndex((p) => SIGNED.test(p.trim()));
  const after: string[] = signed >= 0 ? parts.splice(signed + 1) : [];
  while (parts.length && TO_HIM.test(parts.at(-1)!.trim())) after.unshift(parts.pop()!);
  const body = parts.join("\n\n").trim();
  // 信上面那句“主题写……”里的主题。
  const title = subject ? subject[1] : (/\bsubject\b[^"“\n]{0,20}["“]([^"”\n]+?)[.,]?["”]/i.exec(text.slice(0, head.index))?.[1] ?? "A written request");
  const before = text.slice(0, head.index).replace(/\n[ \t]*-{3,}[ \t]*\s*$/, "");
  return body && title ? { own: { subject: title, body }, talk: tidy([before, ...after, tail].join("\n\n")) } : { talk: text };
}

/** 回话和会话里这一轮的回话一起过信出口把关：下一轮和记录里不带着编出来的事走。from 是这一轮开始前会话里的条数。
 *  “他说过没有”一次问判断模型（letter-judge.ts）；问不成信照出，前面加一句没核对过（unchecked）。
 *  判断模型认为他没说过的句子留在信里，放进 check 交给页面请他核对。 */
export async function gateReply<R extends { text: string; state: BrainState; steps: string[]; usd?: number; law?: string }>(reply: R, from: number, judge = judgeSentences): Promise<{ reply: R; blanks: number; unchecked: boolean; check: string[] }> {
  const said = hisWords(reply.state);
  const mine = reply.state.messages.filter((m, i) => i >= from && m.role === "assistant" && m.content);
  const list = [...new Set([reply.text, ...mine.map((m) => String(m.content))].flatMap(letterSentences))];
  const verdict = await judge(said, list);
  const gate = (t: string) => gateLetters(t, said, reply.law, verdict.flagged);
  const { text, blanks, check } = gate(reply.text);
  const unchecked = !verdict.ok;
  const changed = text !== reply.text;
  if (changed) reply.state.messages = reply.state.messages.map((m, i) => (i >= from && m.role === "assistant" && m.content ? { ...m, content: gate(m.content).text } : m));
  if (!changed && !unchecked && !verdict.usd) return { reply, blanks, unchecked, check };
  const steps = [...reply.steps, ...(blanks ? [`letter-gate:${blanks}`] : []), ...(check.length ? [`letter-check:${check.length}`] : []), ...(unchecked ? ["letter-unchecked"] : [])];
  // 提示放在信前面，免得被当成信的一部分带走。
  const shown = unchecked ? `${/[\u4e00-\u9fff]/.test(said) ? UNCHECKED.zh : UNCHECKED.en}\n\n${text}` : text;
  return { reply: { ...reply, text: shown, steps, usd: (reply.usd ?? 0) + verdict.usd }, blanks, unchecked, check };
}

/** 邮件里的自写信常常没有称呼行，收信人写在信外面那句“Send this to your manager”里（上线抽问）。
 *  信里认不出是给谁的，就看那一句：是董事会、经理、管理公司才带追踪编号；提到外人的不带。 */
export function mailWatch(body: string, talk: string, other?: string): true | "remind" {
  if (/^[ \t>*]*(?:dear\b|to\b|hello\b|hi\b|attn|attention)/im.test(body)) return letterWatch(body, other);
  const line = /\b(?:send|email|copy)\b[^.!?\n]{0,80}\b(?:board|manager|management|president)\b[^.!?\n]{0,40}/i.exec(talk)?.[0];
  return line ? letterWatch(`To ${line}`, other) : letterWatch(body, other);
}
