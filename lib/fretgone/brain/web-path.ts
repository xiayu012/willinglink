// 网页聊天走哪条路（2026-12-24 起默认“减到底”：bare + 自己接着写 + 自写信框 + 信出口把关）。
// 回退：环境变量 FRETGONE_BARE=0 整个网页回原来的路；团队带 old 只让这一个请求走原来的路。邮件、短信不变。
import { activeNow } from "./urgent";
import type { BrainState } from "./brain";
import { gateLetters, letterSentences } from "./letter-gate";
import { judgeSentences } from "./letter-judge";
import { eventFacts, personTurns, PHOTO_LABEL } from "./own-words";
import { isPleading, letterSpan, letterWatch, ownLetter } from "./own-letter";
import { holdsLetter } from "./selfstep";

type Flags = { test?: unknown; old?: unknown; bare?: unknown };

export function webBare(channel: string, team: boolean, body: Flags, env = process.env.FRETGONE_BARE): boolean {
  if (channel !== "web") return false;
  const trying = team && body.test === true;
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

/** 他在问，或者已经说了要什么：用不着替他补问话。 */
const ASKS = /[?？]|\b(?:how (?:do|can|should|much|long)|what (?:can|do|should|are|is|now|if)|can (?:i|we|they|you)|could you|do (?:i|we) have|is (?:it|this|that) (?:legal|allowed|ok)|should (?:i|we)|please|help me|(?:i|we) (?:want|need|would like|'d like|’d like) (?:to|you|a|an|the|help)|write|draft|looking for|any (?:advice|ideas?|suggestions?))\b/i;
const ASKS_ZH = /怎么|如何|吗|呢|能不能|可不可以|可以.{0,6}么|什么|哪|该不该|是否|多少|帮我|帮忙|请|给我|我想|我要|想要|写一?封|写信/;
/** 第一次说这件事、只讲遭遇没有问：代码替他补一句问话（own-words.ts ASK_LINE，2026-12-26 jimmy 点赞批准）。
 *  不补时它常常只说“信放进购物车了”再反问一句：16 次里 11 次讲到法，补了 16 次都讲到。此刻正在出事的不补，先救急。FRETGONE_ASK_FIRST=0 可关。 */
export function mayAsk(before: BrainState | undefined, words: string): boolean {
  const zh = /[\u4e00-\u9fff]/.test(words);
  if (process.env.FRETGONE_ASK_FIRST === "0" || words.trim().length < (zh ? 12 : 40)) return false;
  if (before?.messages.some((m) => m.role === "user")) return false;
  return !(zh ? ASKS_ZH.test(words) || /[?？]/.test(words) : ASKS.test(words)) && !onlyThanks(words) && !activeNow([words]);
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
export const hisWords = (state: BrainState) => [personTurns(state.messages).map((m) => wroteThemselves(String(m.content ?? ""))).join("\n"), ...eventFacts(state.messages)].join("\n\n");

/** 他本人说的话加他照片记录里添的东西；对方回信里提到照片，不等于他有照片。 */
export const ownFacts = (state: BrainState) => [personTurns(state.messages).map((m) => wroteThemselves(String(m.content ?? ""))).join("\n"), ...eventFacts(state.messages).filter((x) => x.startsWith(PHOTO_LABEL))].join("\n\n");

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

/** 整句只是打招呼（英文、中文）：回一句固定话，不调模型。 */
export const onlyHello = (t: string) => /^\s*(?:(?:hi|hello|hey|good (?:morning|afternoon|evening))(?:\s+there)?|你好|您好|在吗|在么)[\s!,.?~！，。？～]*$/i.test(t);
/** 整句只是道谢、说收到了。没带谢字或收到的应声（ok、好的）可能是在点头同意寄出，不算，走卷宗。 */
export const pureThanks = (t: string) => /^\s*(?:(?:ok(?:ay)?|great|perfect|got it|thanks?(?: you)?(?: so much| very much)?|received)[\s,.!~]+)*(?:got it|thanks?(?: you)?(?: so much| very much)?|received)[\s,.!~]*$|^\s*(?:好的?[，, ]*)?(?:收到了?|谢谢(?:你们?|您)?啦?|非常感谢|多谢)[\s,，。.!！~～]*$/i.test(t);
/** 别的语言的招呼和道谢：不用固定话（免得用错语言回人），走短说明那条路。 */
export const otherSmall = (t: string) => /^\s*(?:hola|gracias|muchas gracias|bonjour|salut|merci(?: beaucoup)?|hallo|danke(?: schön)?|ciao|grazie|olá|obrigad[oa]|привет|спасибо|안녕하세요|감사합니다|こんにちは|ありがとう(?:ございます)?|xin chào|cảm ơn)[\s!,.?~¡！。？～]*$/i.test(t);
/** 固定回话。web：这一轮是网页。邮件里的道谢回 NOTHING（收信程序就不回信）。 */
export function fixedReply(t: string, web: boolean): string | undefined {
  const zh = /[\u4e00-\u9fff]/.test(t);
  if (pureThanks(t)) return !web ? "NOTHING" : zh ? "不客气。有新情况随时告诉我。" : "You're welcome. Tell me when something changes.";
  if (web && onlyHello(t)) return zh ? "您好。您的房子或小区遇到什么事了？" : "Hi. What is going on with your home or HOA?";
}

/** 没有卷宗的旧对话转到卷宗上时，带上最近几句。 */
export const recentTalk = (messages: { role: string; content?: unknown }[]) =>
  messages.filter((m) => (m.role === "user" || m.role === "assistant") && m.content).slice(-6)
    .map((m) => `${m.role === "user" ? "They" : "You"}: ${(m.role === "user" ? wroteThemselves(String(m.content)) : String(m.content)).slice(0, 1500)}`).join("\n\n");

/** 这一轮走不走卷宗（case-file.ts）。开发好了的通知、别的语言的招呼道谢不走；正在出事的只有头一句不走（急事要快），下一句就进卷宗。 */
export const takesCaseFile = (t: { said: string; fresh: string; filed: boolean; talked: boolean; done: boolean }) =>
  !t.done && !otherSmall(t.fresh) && (t.filed || t.talked || !activeNow([t.said]));

/** 这封是不是接着前面的：带 In-Reply-To / References（收信程序看信头），或标题带回复、转发前缀。新标题的信自己开一份卷宗。 */
export const mailRelated = (subject: string, header: boolean) => header || /^\s*(?:re|fwd?|回复|答复|转发)\s*[:：]/i.test(subject);
/** 一条往来认标题：去掉回复、转发前缀和追踪编号。 */
export const mailThread = (subject: string) => subject.replace(/\[FG-[A-Z]{2}-[a-z0-9]+\]/gi, "").replace(/^(?:\s*(?:re|fwd?|回复|答复|转发)\s*[:：])+/i, "").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 150);

/** 邮件记进卷宗的那段。第一次、或转发来的，整封给（转来的原文常在引用线下面）；
 *  卷宗里已经有前情的，只给标题和这次新写的，不把引用的旧信再记一遍。 */
export function mailCame(said: string, filed: boolean): string {
  const subject = said.split("\n\n")[0], fresh = newInMail(said);
  return !filed || !fresh || /^\s*(?:fwd?\s*:|转发)/i.test(subject) ? said : `${subject}\n\n${fresh}`;
}

/** 邮件里的自写信和剩下说给他的话：信要单独放在署名后面。信怎么认和网页同一处（own-letter.ts letterSpan）。 */
export function mailLetter(text: string): { own?: { subject: string; body: string }; talk: string } {
  const tidy = (t: string) => t.replace(/^[ \t]*(```|>)[ \t]*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  // 法院答辩状不给信（own-letter.ts isPleading）。
  if (isPleading(text)) return { talk: text };
  const at = letterSpan(text), found = ownLetter(text);
  if (!at || !found) return { talk: text };
  // 紧挨着信的分隔线一起去掉。
  const before = text.slice(0, at.start).replace(/\n[ \t]*-{3,}[ \t]*\s*$/, ""), after = text.slice(at.end).replace(/^\s*-{3,}[ \t]*(?=\n|$)/, "");
  return { own: found, talk: tidy(`${before}\n\n${after}`) };
}

/** 回话和会话里这一轮的回话一起过信出口把关：下一轮和记录里不带着编出来的事走。from 是这一轮开始前会话里的条数。
 *  “他说过没有”一次问判断模型（letter-judge.ts）；问不成信照出，前面加一句没核对过（unchecked）。
 *  判断模型认为他没说过的句子留在信里，放进 check 交给页面请他核对。 */
export async function gateReply<R extends { text: string; state: BrainState; steps: string[]; usd?: number; law?: string }>(reply: R, from: number, judge = judgeSentences): Promise<{ reply: R; blanks: number; unchecked: boolean; check: string[] }> {
  const said = hisWords(reply.state);
  const mine = reply.state.messages.filter((m, i) => i >= from && m.role === "assistant" && m.content);
  const list = [...new Set([reply.text, ...mine.map((m) => String(m.content))].flatMap(letterSentences))];
  const verdict = await judge(said, list);
  const own = ownFacts(reply.state);
  const gate = (t: string) => gateLetters(t, said, reply.law, verdict.flagged, own);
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
export function mailWatch(body: string, talk: string, other?: string, said?: string): true | "remind" {
  if (/^[ \t>*]*(?:dear\b|to\b|hello\b|hi\b|attn|attention)/im.test(body)) return letterWatch(body, other, said);
  const line = /\b(?:send|email|copy)\b[^.!?\n]{0,80}\b(?:board|manager|management|president)\b[^.!?\n]{0,40}/i.exec(talk)?.[0];
  return line ? letterWatch(`To ${line}`, other) : letterWatch(body, other, said);
}
