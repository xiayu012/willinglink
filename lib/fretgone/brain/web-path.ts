// 网页和邮件这条路上的小判断：走不走卷宗、要不要追问、固定回话、信出口把关。
import { isChinese, spokenIn } from "@/workers/gmail/talk-language.mjs";
import type { BrainState } from "./brain";
import { fileOf } from "./case-file";
import { besideLetter, dropUnreadLaw, leftOutNote } from "./letter-law";
import { earlierLetters, saidByDay } from "./chat-state";
import { doubtKey, gateLetters, letterDoubts, letterSentences } from "./letter-gate";
import { judgeSentences } from "./letter-judge";
import { ANSWERED, ANSWERS_LABEL, eventFacts, isNotice, isSelfLine, ownCameIn, personTurns, PHOTO_LABEL } from "./own-words";
import { typedInBoxes } from "./letter-boxes";
import { letterWatch, type OwnLetter, ownLetters, unsealed } from "./own-letter";

/** 给用户看的：这封没核对过。 */
export const UNCHECKED = { en: "I could not check the facts in the letter below this time. Please read them over before you send it.", zh: "下面这封信里的事实这次没能核对，寄出前请您自己看一遍。" };

/** 把关时认的证据：他自己打的话和传的文件。代码替他说的那句、系统通知都不算。
 *  会话里那条只留了前 6000 字、不带文件：这一轮的全文和文件由 more 给，以前几轮的在卷宗里（ownCameIn）。 */
export const hisWords = (state: BrainState, more: string[] = []) => [personTurns(state.messages).map((m) => wroteThemselves(String(m.content ?? ""))).join("\n"), ...eventFacts(state.messages), ...ownCameIn(fileOf(state)), ...typedInBoxes(state.chat?.messages), ...more].join("\n\n");

/** 他本人说的话加他照片记录里添的东西；对方回信里提到照片，不等于他有照片。 */
export const ownFacts = (state: BrainState, more: string[] = []) => [personTurns(state.messages).map((m) => wroteThemselves(String(m.content ?? ""))).join("\n"), ...eventFacts(state.messages).filter((x) => x.startsWith(PHOTO_LABEL)), ...ownCameIn(fileOf(state)), ...typedInBoxes(state.chat?.messages), ...more].join("\n\n");

const MARK = "\nWhat they just wrote:\n";

/** 引用的上一封：行首带 ">" 的，和 “On … wrote:” 那一行。 */
const unquoted = (t: string) => t.split("\n").filter((l) => !/^[ \t]*>|^[ \t]*On .{5,120}wrote:[ \t]*$/.test(l)).join("\n");

/** 邮件那一条“用户消息”前面垫着我们发过的信和我们查到的情况（email-ai.mjs），那些不是他说的：
 *  只认往来里他写的几封和这次新写的。网页的话没有这个记号，原样。 */
export const wroteThemselves = (content: string): string => { const { earlier, fresh } = mailParts(content); return [...earlier, fresh].join("\n"); };
/** 他以前写的几封（没记日子），和这次新写的。 */
function mailParts(content: string): { earlier: string[]; fresh: string } {
  const at = content.lastIndexOf(MARK);
  if (at < 0) return { earlier: [], fresh: content };
  const earlier = content.slice(0, at).split("\n---\n").flatMap((part) => {
    const m = /(?:^|\n)They wrote \([^\n]*\):\n([\s\S]*)$/.exec(part);
    return m ? [m[1]] : [];
  });
  return { earlier, fresh: unquoted(content.slice(at + MARK.length)) };
}

/** 几只手核对地址、名字、数字用的：他本人在这件事里打过的全部的字和传的文件，从早到晚，一句不截（会话里那条只留了前 6000 字、不带文件）。
 *  别人的回信、各户的回答、我们自己发过的邮件都不算。came：这一回来的整段。mail：这是邮件。 */
export function heardFrom(state: BrainState | undefined, came: string, mail = false): string {
  const flat = (t: string) => t.replace(/\s+/g, " ").trim(), list: string[] = [];
  // 邮件里引用的往来不是他写的；他转来的那封算他给的文件。
  const own = (t: string) => { const x = mail ? unquoted(t) : t; return mail && !/^\s*(?:fwd?\s*:|转发)/i.test(t) ? x.split(/\n[ \t]*On .{5,120}wrote:|\n[ \t]*-{3,}[ \t]*Original Message/)[0] : x; };
  const put = (text: string) => {
    const t = own(text).trim(), x = flat(t), at = list.findIndex((y) => x.includes(flat(y)));
    if (!x || x.startsWith(ANSWERED) || x.startsWith(ANSWERS_LABEL) || isNotice(t) || list.some((y) => flat(y).includes(x))) return;
    if (at < 0) list.push(t); else list[at] = t;
  };
  for (const m of personTurns(state?.messages ?? [])) { const { earlier, fresh } = mailParts(String(m.content ?? "")); [...earlier, fresh].forEach(put); }
  if (state) { for (const x of saidByDay(state)) put(x.text); for (const x of ownCameIn(fileOf(state))) put(x); }
  put(came);
  return list.join("\n");
}

/** 给判断模型和校信的看：和 hisWords 同样的话，知道是哪天说的写上哪天（以前说的“昨天”不是今天的昨天），重复的只留一份。
 *  state 的最后一句和 more 是这一回合说的。全是今天说的就不标。 */
export function saidWhen(state: BrainState, more: string[] = [], now = new Date()): string {
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }), flat = (t: string) => t.replace(/\s+/g, " ").trim();
  let list: { day?: string; text: string }[] = saidByDay(state);
  const put = (day: string | undefined, text: string) => {
    const x = flat(text), near = (y: { day?: string }) => !day || !y.day || y.day === day;
    if (!x || list.some((y) => near(y) && flat(y.text).includes(x))) return;
    list = [...list.filter((y) => !(y.day === day && x.includes(flat(y.text)))), { day, text: text.trim() }];
  };
  const last = state.messages.findLast((m) => m.role === "user" && !isSelfLine(m.content));
  let mail = "";
  for (const m of state.messages) for (const own of personTurns([m])) {
    const { earlier, fresh } = mailParts(String(own.content ?? ""));
    for (const x of earlier) put(undefined, x);
    put(m === last ? today : undefined, fresh);
    if (m === last) mail = flat(wroteThemselves(String(own.content ?? "")));
  }
  for (const x of ownCameIn(fileOf(state))) put(undefined, x);
  // 邮件的 more 里前几封和新写的连在一起，上面已经分开放过。对方的回信、系统通知（里面有 AI 以前写的信）不是他说的。
  for (const x of more) if (flat(x) !== mail && !x.startsWith(ANSWERED) && !isNotice(x)) put(today, x);
  const label = (day?: string) => (day === today ? `Said today, ${day}:` : day ? `Said on ${day}:` : "Said earlier, the day is not recorded:");
  const said = list.every((x) => x.day === today) ? list.map((x) => x.text) : [...list.filter((x) => !x.day), ...list.filter((x) => x.day)].map((x) => `${label(x.day)}\n${x.text}`);
  return [...said, ...eventFacts(state.messages)].join("\n\n");
}

/** 来信里这次新写的部分：第一段是标题（email-ai.mjs 拼的），引用的旧信和签名不算。 */
export const newInMail = (text: string) => unquoted(text.split("\n\n").slice(1).join("\n\n").split(/\n[ \t]*On .{5,120}wrote:|\n-- ?\n|\n[ \t]*-{3,}[ \t]*Original Message/)[0]).replace(/^sent from my .*$/gim, "").trim();


/** 整句只是打招呼（英文、中文）：回一句固定话，不调模型。 */
export const onlyHello = (t: string) => /^\s*(?:(?:hi|hello|hey|good (?:morning|afternoon|evening))(?:\s+there)?|你好|您好|在吗|在么)[\s!,.?~！，。？～]*$/i.test(t);
/** 整句只是道谢、说收到了。没带谢字或收到的应声（ok、好的）可能是在点头同意寄出，不算，走卷宗。 */
export const pureThanks = (t: string) => /^\s*(?:(?:ok(?:ay)?|great|perfect|got it|thanks?(?: you)?(?: so much| very much)?|received)[\s,.!~]+)*(?:got it|thanks?(?: you)?(?: so much| very much)?|received)[\s,.!~]*$|^\s*(?:好的?[，, ]*)?(?:收到了?|谢谢(?:你们?|您)?啦?|非常感谢|多谢)[\s,，。.!！~～]*$/i.test(t);
/** 别的语言的招呼和道谢：不用固定话（免得用错语言回人），走短说明那条路。 */
export const otherSmall = (t: string) => /^\s*(?:hola|gracias|muchas gracias|bonjour|salut|merci(?: beaucoup)?|hallo|danke(?: schön)?|ciao|grazie|olá|obrigad[oa]|привет|спасибо|안녕하세요|감사합니다|こんにちは|ありがとう(?:ございます)?|xin chào|cảm ơn)[\s!,.?~¡！。？～]*$/i.test(t);
const BYE = { en: "You're welcome. Tell me when something changes.", zh: "不客气。有新情况随时告诉我。" };
/** 上一句话在等他答：问了话，或者说了“要的话说一声”。拿不准就算在等，交给 AI 去接。 */
const WAITS = /[?？]|\b(?:say (?:so|yes|the word)|tell (?:me|us)|let (?:me|us) know|send (?:me|us)|give (?:me|us)|reply|answer|confirm|if you (?:want|would like|'d like|prefer|agree)|want (?:me|us) to|shall|should I|can (?:write|send|call|do)|ready to)\b|说一声|告诉我|告诉我们|回复|回一个|要不要|要的话|如果您?你?(?:想|要|愿意|同意)|发给我|可以替/i;
const awaits = (last: string) => { const t = last.replace(/\u2063{3}\n[\s\S]*?\n\u2063{2}(?!\u2063)/g, ""); return Boolean(t.trim()) && !Object.values(BYE).some((b) => t.trim() === b) && WAITS.test(t); };
/** 固定回话。web：这一轮是网页。邮件里的道谢回 NOTHING（收信程序就不回信）。last：我们上一句说的，在等他答的（“Perfect, thanks!”多半是在点头）不用固定话。lang：这段对话说的是哪种话。 */
export function fixedReply(t: string, web: boolean, { last = "", lang = "" }: { last?: string; lang?: string } = {}): string | undefined {
  const mine = spokenIn(t), tongue = mine === "zh" || !lang ? mine : lang, zh = tongue === "zh";
  if (pureThanks(t)) return awaits(last) ? undefined : !web ? "NOTHING" : zh ? BYE.zh : tongue === "en" ? BYE.en : undefined;
  if (web && onlyHello(t)) return zh ? "您好。您的房子或小区遇到什么事了？" : "Hi. What is going on with your home or HOA?";
}

/** 没有卷宗的旧对话转到卷宗上时，带上最近几句。 */
export const recentTalk = (messages: { role: string; content?: unknown }[]) =>
  messages.filter((m) => (m.role === "user" || m.role === "assistant") && m.content).slice(-6)
    .map((m) => `${m.role === "user" ? "They" : "You"}: ${(m.role === "user" ? wroteThemselves(String(m.content)) : String(m.content)).slice(0, 1500)}`).join("\n\n");

/** 这一轮走不走正路。只有开发好了的通知、别的语言的招呼道谢不走。正在出事的也走（2026-12-28：原来头一句绕去老说明，“管不了董事会”被当成停电也绕了过去）；急事的头一句由代码先说（urgent.ts）。 */
export const takesCaseFile = (t: { fresh: string; done: boolean }) => !t.done && !otherSmall(t.fresh);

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

/** 邮件里的自写信和剩下说给他的话：信要单独放在署名后面。信怎么认和网页同一处（own-letter.ts）。
 *  own 是最后一封，others 是它前面的几封。 */
export function mailLetter(text: string, asIs = false): { own?: OwnLetter; others?: OwnLetter[]; talk: string } {
  const tidy = (t: string) => t.replace(/^[ \t]*(```|>)[ \t]*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  // 法院答辩状不给信（own-letter.ts isPleading）。
  const found = ownLetters(text, asIs);
  if (!found.length) return { talk: text };
  // 紧挨着信的分隔线一起去掉。
  const talk = found.reduceRight((t, { at }) => `${t.slice(0, at[0]).replace(/\n[ \t]*-{3,}[ \t]*\s*$/, "")}\n\n${t.slice(at[1]).replace(/^\s*-{3,}[ \t]*(?=\n|$)/, "")}`, text);
  const [own, ...others] = found.map(({ at: _at, n: _n, ...x }): OwnLetter => x).reverse();
  return { own, ...(others.length ? { others: others.reverse() } : {}), talk: tidy(unsealed(talk)) };
}

/** 删了哪几句告诉他；开头的 “I left out ” 让把关认得这行不是信。 */
export const removedNote = (removed: string[], zh: boolean) => {
  const lines = removed.map((x) => `“${x}”`).join(" ");
  return zh ? `信里删掉了这几个字句，因为您没跟我们说过：${lines} 要是确有其事，告诉我们，我们加回去。` : `I left out of the letter what you had not told us: ${lines} If it is true, say so and we will put it back.`;
};

/** 回话和会话里这一轮的回话一起过信出口把关：下一轮和记录里不带着编出来的事走。from 是这一轮开始前会话里的条数。
 *  “他说过没有”一次问判断模型（letter-judge.ts）；问不成信照出，前面加一句没核对过（unchecked）。
 *  代码核不上的证据、日期、钱数这类疑点也在这一次里问，它说没说过才删、才挖空。
 *  判断模型认为他没说过的句子留在信里，放进 check 交给页面请他核对。 */
export async function gateReply<R extends { text: string; state: BrainState; steps: string[]; usd?: number; law?: string; lawOriginal?: string }>(reply: R, from: number, judge = judgeSentences, more: string[] = [], now = new Date()): Promise<{ reply: R; blanks: number; unchecked: boolean; check: string[]; removed: string[] }> {
  const said = hisWords(reply.state, more), own = ownFacts(reply.state, more);
  const mine = reply.state.messages.filter((m, i) => i >= from && m.role === "assistant" && m.content);
  const texts = [reply.text, ...mine.map((m) => String(m.content))], list = [...new Set(texts.flatMap(letterSentences))];
  const verdict = await judge(saidWhen(reply.state, more, now), list, { doubts: letterDoubts(texts, said, reply.law, own, now), earlier: earlierLetters(reply.state), now });
  // 信里引了没读到原文的条文（回话自己说没核实的也算），整句拿掉（letter-law.ts）。
  const gate = (t: string) => {
    const got = gateLetters(t, said, reply.law, verdict.flagged, own, now, (d) => Boolean(verdict.ok && verdict.unsaid?.has(doubtKey(d))));
    const sourced = reply.lawOriginal === undefined ? { text: got.text, dropped: [] as string[] } : dropUnreadLaw(got.text, () => reply.lawOriginal!);
    return { ...got, ...sourced };
  };
  const { text, blanks, check, removed, dropped } = gate(reply.text);
  const unchecked = !verdict.ok;
  const changed = text !== reply.text;
  if (changed) reply.state.messages = reply.state.messages.map((m, i) => (i >= from && m.role === "assistant" && m.content ? { ...m, content: gate(m.content).text } : m));
  if (!changed && !unchecked && !verdict.usd) return { reply, blanks, unchecked, check, removed };
  const steps = [...reply.steps, ...(blanks ? [`letter-gate:${blanks}`] : []), ...(check.length ? [`letter-check:${check.length}`] : []), ...(removed.length ? [`letter-cut:${removed.length}`] : []), ...(dropped.length ? [`letter-law:${dropped.join("+").slice(0, 120)}`] : []), ...(unchecked ? ["letter-unchecked"] : [])];
  // 提示放在信前面，免得被当成信的一部分带走。
  const zh = isChinese(said);
  const notes = [...(removed.length ? [removedNote(removed, zh)] : []), ...(dropped.length ? [leftOutNote(dropped, zh)] : [])].join("\n\n");
  // 挨着信放，不抢在答案前头。
  const withNotes = (t: string) => besideLetter(t, notes);
  const noted = notes ? withNotes(text) : text;
  if (notes) {
    const last = reply.state.messages.at(-1);
    if (last?.role === "assistant") reply.state.messages = [...reply.state.messages.slice(0, -1), { ...last, content: withNotes(String(last.content ?? "")) }];
  }
  const shown = unchecked ? `${zh ? UNCHECKED.zh : UNCHECKED.en}\n\n${noted}` : noted;
  return { reply: { ...reply, text: shown, steps, usd: (reply.usd ?? 0) + verdict.usd }, blanks, unchecked, check, removed };
}

/** 邮件里的自写信常常没有称呼行，收信人写在信外面那句“Send this to your manager”里（上线抽问）。
 *  信里认不出是给谁的，就看那一句：是董事会、经理、管理公司才带追踪编号；提到外人的不带。 */
export function mailWatch(body: string, talk: string, other?: string, said?: string, to = ""): true | "remind" {
  if (/^[ \t>*]*(?:dear\b|to\b|hello\b|hi\b|attn|attention)/im.test(body)) return letterWatch(body, other, said, to);
  if (to) return letterWatch("", other, said, to);
  // “send this to your claims manager”：只取收信人那几个字，前面的词一起带上，分得出是不是外人。
  const line = /\b(?:send|email|copy)\b[^.!?\n]{0,60}?\b((?:the|your|my|our)\s+(?:[\w'’-]+\s+){0,4}?(?:board(?: (?:president|of \w+))?|manager|management(?: company)?|president))\b/i.exec(talk)?.[1];
  return line ? letterWatch(`To: ${line}`, other) : letterWatch(body, other, said);
}
