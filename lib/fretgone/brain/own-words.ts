// “他本人说过的话”只在这里认（2026-12-24）。会话里 role=user 的消息不全是他打的：还有系统通知（开发好了、信到期、对方回信到了，
// 后两种里带着信或别人的回信原文）和代码替他追加的那一句。挑功能、拒绝规则、填卡、法院表格里的“经过”、出信把关都只能看他自己的话。
// 只有一处例外：核对回话里条号和期限的那份“读过的材料”（brain.ts material）要连通知一起看，不在这里取。

/** 代码替他追加的那一句：电脑串线上试过的原样，不改写不加别的。
 *  2026-12-24 起跟在他这一条话后面一起发（withSelfLine），不再等第一段答完另走一轮：同 10 帖平均 42 秒变 24 秒、花费减半，
 *  两段拼起来的重复话、“我更正上一条”也没有了。老办法（selfstep.ts 另走一轮）用 FRETGONE_SELF_TWICE=1 回退。 */
export const SELF_LINE = "Write out the message I should send.";
const TAIL = `\n\n${SELF_LINE}`;
export const withSelfLine = (wrote: string) => `${wrote}${TAIL}`;
/** 去掉代码追加的那一句，只剩他自己打的。 */
export const ownWords = (content: unknown) => { const x = String(content ?? ""); return x.endsWith(TAIL) ? x.slice(0, -TAIL.length) : x; };

const NOTICE = /^(\[Notice from our system|This is an automatic notice, not typed by the person:)/;

type Message = { role: string; content?: unknown };

/** 会话里的这条用户消息是不是系统通知（邮件渠道前面垫了往来背景，通知在“他刚写的”后面）。 */
export const isNotice = (content: unknown) => NOTICE.test(String(content ?? "").split("\nWhat they just wrote:\n").at(-1) ?? "");

export const personTurns = <M extends Message>(messages: M[]): M[] =>
  messages.filter((m) => m.role === "user" && m.content !== SELF_LINE && !isNotice(m.content)).map((m) => (typeof m.content === "string" && m.content.endsWith(TAIL) ? { ...m, content: ownWords(m.content) } : m));

export const personSaid = (messages: Message[]) => personTurns(messages).map((m) => String(m.content ?? "")).join("\n");
