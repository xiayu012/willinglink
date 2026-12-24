// “他本人说过的话”只在这里认（2026-12-24）。会话里 role=user 的消息不全是他打的：还有系统通知（开发好了、信到期、对方回信到了，
// 后两种里带着信或别人的回信原文）和代码替他追加的那一句。挑功能、拒绝规则、填卡、法院表格里的“经过”、出信把关都只能看他自己的话。
// 只有一处例外：核对回话里条号和期限的那份“读过的材料”（brain.ts material）要连通知一起看，不在这里取。

/** selfstep.ts 替他追加的那一句：电脑串线上试过的原样，不改写不加别的。 */
export const SELF_LINE = "Write out the message I should send.";

const NOTICE = /^(\[Notice from our system|This is an automatic notice, not typed by the person:)/;

type Message = { role: string; content?: unknown };

/** 会话里的这条用户消息是不是系统通知（邮件渠道前面垫了往来背景，通知在“他刚写的”后面）。 */
export const isNotice = (content: unknown) => NOTICE.test(String(content ?? "").split("\nWhat they just wrote:\n").at(-1) ?? "");

export const personTurns = <M extends Message>(messages: M[]): M[] =>
  messages.filter((m) => m.role === "user" && m.content !== SELF_LINE && !isNotice(m.content));

export const personSaid = (messages: Message[]) => personTurns(messages).map((m) => String(m.content ?? "")).join("\n");
