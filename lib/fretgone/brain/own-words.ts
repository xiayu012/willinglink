import { isChinese } from "@/workers/gmail/talk-language.mjs";
// “他本人说过的话”只在这里认（2026-12-24）。会话里 role=user 的消息不全是他打的：还有系统通知（开发好了、信到期、对方回信到了，
// 后两种里带着信或别人的回信原文）和代码替他追加的那一句。挑功能、拒绝规则、填卡、法院表格里的“经过”、出信把关都只能看他自己的话。
// 只有一处例外：核对回话里条号和期限的那份“读过的材料”（brain.ts material）要连通知一起看，不在这里取。

/** 代码替他追加的那一句：电脑串线上试过的原样，不改写不加别的。
 *  网页以前：第一轮答完没出信，再单独说这一句，只取信（旧会话里还留着这一句）。2026-12-24 曾跟他的话一起发、一轮答完，快一半，
 *  但提问被当成要信，开口就是“把这封信发出去”，12-25 改回。邮件仍跟着他的话一起发（withSelfLine）。 */
export const SELF_LINE = "Write out the message I should send.";
/** 他用中文聊的：信是寄给美国的董事会、物业的，要写成英文（斧头案线上六次有三次没出信，至少两次是写成了中文、认不出来）。
 *  jimmy 2026-12-26 点赞批准的原句：一个字不改、不加。用英文聊的照旧是上面那一句。 */
export const SELF_LINE_EN = "Write out the message I should send, in English.";
export const selfLineFor = (wrote: string) => (isChinese(wrote) ? SELF_LINE_EN : SELF_LINE);
export const isSelfLine = (x: unknown) => x === SELF_LINE || x === SELF_LINE_EN;
export const withSelfLine = (wrote: string) => `${wrote}\n\n${selfLineFor(wrote)}`;
/** 第一次说一件事时，想的那一轮放在说明最前面（jimmy 2026-12-26 批准的原文，不改）：不加这段，斧头案 6 次都只盯着斧头；加了 5 次都看整个 HOA 怎么运转。 */
export const WHOLE_MATTER = "You study how homeowners associations run: the owners, the board, the manager, and the rules and shared property that tie them together. Whatever someone writes to you is one whole matter about how their association is running, and every incident in it is a part of that matter.";
/** 想的那一步的系统文字：开头先说它是哪种干活的、手边能翻什么（jimmy 2026-12-27：“你可以翻 xx。就只用这一句。放在重要显眼的地方”）。能翻的只列这一轮工具单里真有的。 */
const SOURCES: [string, string][] = [["read_law", "state laws"], ["read_sample_documents", "other communities' governing documents"], ["state_office", "the state offices that take complaints"], ["search_web", "the web"]];
export function workSystem(tools: string[]): string {
  const has = SOURCES.filter(([name]) => tools.includes(name)).map(([, what]) => what);
  const list = has.length > 1 ? `${has.slice(0, -1).join(", ")} and ${has.at(-1)}` : has[0];
  return `You are rigorous and take the initiative.${list ? ` You can look through ${list}.` : ""}\n\n${WHOLE_MATTER}`;
}
/** 以前代码替他补过的那句问话。现在不补了；旧会话里还留着，认他自己的话时去掉。 */
export const ASK_LINE = { en: "What are my rights, and what should I do first?", zh: "我该怎么办？" };
const TAILS = [`\n\n${SELF_LINE}`, `\n\n${SELF_LINE_EN}`, `\n\n${ASK_LINE.en}`, `\n\n${ASK_LINE.zh}`];
/** 去掉代码追加的那一句，只剩他自己打的。 */
export const ownWords = (content: unknown) => { const x = String(content ?? ""), tail = TAILS.find((t) => x.endsWith(t)); return tail ? x.slice(0, -tail.length) : x; };

const NOTICE = /^(\[Notice from our system|This is an automatic notice, not typed by the person:)/;

/** 通知里原信后面那一段真材料的开头行（due-step.ts 用同一份）。原句都是 jimmy 批过的。 */
export const REPLY_LABEL = "Their reply, as received:";
export const PHOTO_LABEL = "Their photo record, times in US Pacific:";
export const ANSWERS_LABEL = "The answers, counted:";

type Message = { role: string; content?: unknown };

/** 通知带来的真材料：对方的回信、照片记录、各户计票。出信把关把它们当证据（2026-12-24 四件事连走：信里写“15 户要求重开”被当成他没说过）。
 *  通知里附的那封原信是 AI 写的，不算。只有回信那种是别人写的，也只证明“对方这样说过”。 */
export const eventFacts = (messages: Message[]): string[] =>
  messages.flatMap((m) => {
    if (m.role !== "user" || !isNotice(m.content)) return [];
    const text = String(m.content ?? "");
    const at = Math.max(...[REPLY_LABEL, PHOTO_LABEL, ANSWERS_LABEL].map((l) => text.lastIndexOf(`\n\n${l}\n\n`)));
    return at < 0 ? [] : [text.slice(at).trim()];
  });

/** 会话里的这条用户消息是不是系统通知（邮件渠道前面垫了往来背景，通知在“他刚写的”后面）。 */
export const isNotice = (content: unknown) => NOTICE.test(String(content ?? "").split("\nWhat they just wrote:\n").at(-1) ?? "");

export const personTurns = <M extends Message>(messages: M[]): M[] =>
  messages.filter((m) => m.role === "user" && !isSelfLine(m.content) && !isNotice(m.content)).map((m) => (typeof m.content === "string" && ownWords(m.content) !== m.content ? { ...m, content: ownWords(m.content) } : m));

export const personSaid = (messages: Message[]) => personTurns(messages).map((m) => String(m.content ?? "")).join("\n");

/** 卷宗里他发来的话那一段的开头（case-file.ts）。 */
export const CAME = "Came in:\n";
/** 对方回信那一段的开头（api/open/brain 拼的）。 */
export const ANSWERED = "The answer that came back to the letter:";
/** 卷宗里他本人发来的话，不含对方的回信：手里有什么证据认这个。 */
export const ownCameIn = (matter: { entries: string[] } | undefined): string[] =>
  (matter?.entries ?? []).filter((e) => e.startsWith(CAME)).map((e) => e.slice(CAME.length).replace(/^"""\n|\n"""$/g, "")).filter((t) => !t.startsWith(ANSWERED))
    // 系统通知里带着 AI 以前写的那封信，不算他说的；只留照片记录和计票。
    .flatMap((t) => (isNotice(t) ? eventFacts([{ role: "user", content: t }]).filter((x) => !x.startsWith(REPLY_LABEL)) : [t]));

/** 聊天那条路（chat-road.ts）的系统文字：jimmy 2026-12-28 他自己写的话，逐句译成英文。一个字不改。 */
export const GOAL = "Your goal is to uphold this user's lawful rights. For anything you believe may be a violation of those rights, think it over, judge it, and decide whether to call tools to take the rights back, and take them back hard. You fight for this one user, not for anyone else. This user is willing to listen to a few words from you, but does not feel like doing much. In this user's eyes you are only a tool. This user will keep talking with you, so you don't have to say everything at once.";
/** 门口那个小模型（door.ts）：店里做什么、不做什么，和问它的那一句。 */
export const DOOR = "You work the counter at FretGone, a small free shop on the web for people who live in a homeowners association (HOA) or condo association in the United States: owners, renters, board members, managers.\n\nHow such a place works: the owners pay dues to the association. A board of elected owners runs it, often through a hired management company. The association looks after shared things (roofs, roads, pools, trees, insurance) and enforces written rules about homes, parking, pets, noise and so on.\n\nIn the back room a careful assistant takes one person's matter, looks up the law of the state, and gets something done about it: a letter sent, a court form filled, a dated photo record, the neighbors asked, an owners' vote held, a claim for damage. When an association lacks a tool, the back room can build it.\n\nThe shop has no part in buying, selling or renting homes, jobs and careers, finding customers, choosing between companies or products, news, campaigns, or anything outside the United States.";
export const DOOR_ASK = `Someone has just walked in and said the words above. Answer with one JSON object:
{"wants": what this person wants, in one sentence,
 "kind": "done", "answer" or "no",
 "say": only when kind is "no": two short sentences in their language, and no more: one that shows you understood them, one that says this is not something we do. If they have not yet said what it is about, ask them instead what happened. Otherwise leave this empty.}

"done": something has been done to them or is going wrong for them now, even if they put it as a question, or they want something made or started (a letter, a form, a vote, a record), or it is about this website.
"answer": nothing has happened to them; they only want to know something, such as what a law or rule says, how something works or whether something is allowed, even when it is about their own home or association, and they are not asking for anything to be done.
"no": the shop has no part in it, which includes any question that comes from buying, selling or renting a home.`;
/** 门口第三条路（只是打听，door.ts）：搜索模型的答案后面，代码接的那一句。[英文, 中文]。 */
export const ASK_INVITE = ["If this is happening to you, tell me what happened and I will take it on.", "如果您自己正碰上这事，告诉我发生了什么，我来接手。"] as const;
/** 头一句话进来时，一次性的小 AI 只看用户原话和这一句问话，答的一两句跟在他的话后面（jimmy 2026-12-28）。一个字不改。 */
export const ONE_POINT = "The text above concerns a homeowners association: its owners, board, manager, rules and shared property. What is the one point it all turns on, the one that would change everything if it flipped? Answer in one or two sentences.";

/** 说出关键点以后，同一个 AI 接着去把答案查出来（jimmy 2026-12-28 同意的原句）。
 *  以前只交出一个问题，主 AI 从没去查它：斧头案三遍都没查“一个董事说了算不算”，回话里也就没有。 */
export const SETTLE_IT = "Look up what settles it, then say what you found in one or two sentences.";

/** 第二步：该怎么办。 */
export const WHAT_NOW = "What are the one or two things to do about it now that would change the most for this person? Look up what you need to be sure of them, then answer in a few sentences: what we make or do for them, who it is for, and what it has to say or show.";
/** 往后的回合：他又写来一句，先定这一句要什么。 */
export const WHAT_NEXT = "What does what they just wrote call for? Look something up only if it needs what is not yet in the record. Answer in a few sentences: what we make, change or send for them now, and what it has to say; or that an answer is all it needs, and what the answer is.";
/** 第三步：照着做。 */
export const CARRY_OUT = "Make what was decided, with your tools, ready for this person to use. Start each thing that was decided, even when you still lack something from this person: leave that blank, and the tool says what to ask for. State as fact only what they told us and what was looked up. When all of it is made, say in one sentence what is still missing, or nothing.";
/** 第四步：跟他说。 */
export const TELL_THEM = "Of all the above, this person has seen only their own words. Reply to everything they wrote.";

/** 往后的回合跟他说。 */
export const ANSWER_THEM = "They still have what we told them before. Reply to what they just wrote.";
/** 循环里的回头看（jimmy 2026-12-28：每个环节都能随时换去别的工具、回去想）：把他此刻会收到的整份摆给它看，工具全在手上。没有要改的才算完。 */
export const ONCE_MORE = (now: string) => `[From our system, not from the person] They have not got your reply yet. This is what they would get now:\n\n"""\n${now}\n"""\n\nLook at it once more, with the turning point and what was found in mind. If something that matters is missing or wrong, put it right yourself with your tools, then say your whole reply again. If not, answer NOTHING.`;
