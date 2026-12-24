// 网页聊天走哪条路（2026-12-24 起默认“减到底”：bare + 自己接着写 + 自写信框 + 信出口把关）。
// 回退：环境变量 FRETGONE_BARE=0 整个网页回原来的路；团队带 old 只让这一个请求走原来的路。邮件、短信不变。
import type { BrainState } from "./brain";
import { gateLetters } from "./letter-gate";
import { holdsLetter, SELF_LINE } from "./selfstep";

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
 * 现在默认关，只有团队测试带 bare 走得到；FRETGONE_EMAIL_BARE=0 整个关掉。 */
export function mailBare(channel: string, team: boolean, body: Flags & { outsider?: unknown }, env = process.env.FRETGONE_EMAIL_BARE): boolean {
  if (channel !== "email" || body.outsider === true || env === "0") return false;
  return team && body.test === true && body.bare === true;
}

/** 要不要替他追加那一句：打招呼和短应答不追加；这段对话里已经出过信的不再追加；第一轮已经很久的不追加（整个请求有时限）。 */
export function maySelfstep(before: BrainState | undefined, words: string, spentMs: number): boolean {
  // 中文一个字顶好几个字母：二十来个字就能把事说清，按另一个门槛算。
  const enough = /[\u4e00-\u9fff]/.test(words) ? 12 : 40;
  if (words.trim().length < enough || spentMs > 120_000) return false;
  if (before?.drafts?.length) return false;
  return !before?.messages.some((m) => m.role === "assistant" && holdsLetter(String(m.content ?? "")));
}

/** 把关时认的证据：他自己打的话和传的文件。代码替他说的那句、系统通知都不算。 */
export const hisWords = (state: BrainState) => state.messages.filter((m) => m.role === "user" && m.content !== SELF_LINE && !String(m.content ?? "").startsWith("[Notice")).map((m) => String(m.content ?? "")).join("\n");

/** 回话和会话里这一轮的回话一起过信出口把关：下一轮和记录里不带着编出来的事走。from 是这一轮开始前会话里的条数。 */
export function gateReply<R extends { text: string; state: BrainState; steps: string[]; law?: string }>(reply: R, from: number): { reply: R; blanks: number } {
  const said = hisWords(reply.state);
  const { text, blanks } = gateLetters(reply.text, said, reply.law);
  if (!blanks) return { reply, blanks };
  reply.state.messages = reply.state.messages.map((m, i) => (i >= from && m.role === "assistant" && m.content ? { ...m, content: gateLetters(m.content, said, reply.law).text } : m));
  return { reply: { ...reply, text, steps: [...reply.steps, `letter-gate:${blanks}`] }, blanks };
}
