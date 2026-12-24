// 网页聊天走哪条路（2026-12-24 起默认“减到底”：bare + 自己接着写 + 自写信框 + 信出口把关）。
// 回退：环境变量 FRETGONE_BARE=0 整个网页回原来的路；团队带 old 只让这一个请求走原来的路。邮件、短信不变。
import type { BrainState } from "./brain";
import { citations, RULE, sentences } from "./cited";
import { honest, split, type Card } from "./claimed";
import { judge } from "./judge";
import { gateLetters, letterSentences } from "./letter-gate";
import { judgeSentences } from "./letter-judge";
import { askCourt, askDid, askLaw, askRedo, chatOf, pieces, type Ask } from "./outlet";
import { letterSpan, ownLetter } from "./own-letter";
import { personSaid } from "./own-words";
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
export const hisWords = (state: BrainState) => personSaid(state.messages);

type Gated = { text: string; state: BrainState; steps: string[]; usd?: number; law?: string; redone?: boolean; offers?: Card[] };

/** 回话和会话里这一轮的回话一起过出口把关：下一轮和记录里不带着编出来的事走。from 是这一轮开始前会话里的条数。
 *  几问一起发给判断模型（letter-judge.ts、outlet.ts）：信里的事他说过没有（问不成信照出，前面加一句没核对过）、
 *  聊天里说没说过头、打回重答的痕迹、信是不是法院文书；法条说法对不对只记进 steps，不改字。 */
export async function gateReply<R extends Gated>(reply: R, from: number, letters = judgeSentences, ask: Ask = judge): Promise<{ reply: R; blanks: number; unchecked: boolean; court: boolean }> {
  const said = hisWords(reply.state);
  const mine = reply.state.messages.filter((m, i) => i >= from && m.role === "assistant" && m.content);
  const texts = [...new Set([reply.text, ...mine.map((m) => String(m.content))])];
  const chat = pieces(texts.flatMap(chatOf));
  const claimsLaw = [...new Set(sentences(reply.text).map((s) => s.trim()).filter((s) => citations(s).length || RULE.test(s)))];
  const at = letterSpan(reply.text);
  const [verdict, did, redo, law, court] = await Promise.all([
    letters(said, [...new Set(texts.flatMap(letterSentences))]),
    askDid(ask, chat),
    askRedo(ask, reply.redone ? chat : []),
    askLaw(ask, reply.law ?? "", reply.law ? claimsLaw : []),
    askCourt(ask, at ? reply.text.slice(at.start, at.end) : ""),
  ]);
  // 回话里自己写的信（法院文书不算）也是真信，说“写好了”不换。
  const claims = { sent: did.sent, written: did.written, own: !court.court && Boolean(ownLetter(reply.text)) };
  const passedOn = reply.steps.some((s) => s.startsWith("pass_on"));
  let dropped = 0, overclaimed = false, blanked = 0;
  const gate = (t: string) => {
    // 打回重答漏出来的话整句拿掉，再查说过头的和信里编的。
    let out = redo.flagged.size ? split(t).map((s) => (redo.flagged.has(s.trim()) ? (dropped++, /\n$/.test(s) ? "\n" : "") : s)).join("").replace(/\n{3,}/g, "\n\n").trim() : t;
    const fixed = honest(out, reply.offers ?? [], reply.state.drafts, passedOn, true, claims);
    if (fixed !== out) overclaimed = true;
    const letter = gateLetters(fixed, said, reply.law, verdict.flagged);
    blanked = letter.blanks;
    return letter.text;
  };
  for (const m of mine) m.content = gate(String(m.content));
  dropped = 0;
  const text = gate(reply.text);
  const blanks = blanked, unchecked = !verdict.ok;
  const steps = [...reply.steps, ...(blanks ? [`letter-gate:${blanks}`] : []), ...(unchecked ? ["letter-unchecked"] : []), ...(overclaimed ? ["overclaimed"] : []), ...(dropped ? [`redo-talk:${dropped}`] : []), ...(court.court ? ["court-paper"] : []), ...law.p.map((x) => `lawq:${x.p.toFixed(2)}:${x.s.slice(0, 300)}`)];
  // 提示放在信前面，免得被当成信的一部分带走。
  const shown = unchecked ? `${/[\u4e00-\u9fff]/.test(said) ? UNCHECKED.zh : UNCHECKED.en}\n\n${text}` : text;
  const usd = (reply.usd ?? 0) + verdict.usd + did.usd + redo.usd + law.usd + court.usd;
  return { reply: { ...reply, text: shown, steps, usd }, blanks, unchecked, court: court.court };
}
