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
  messages.filter((m) => m.role === "user" && m.content !== SELF_LINE && !isNotice(m.content)).map((m) => (typeof m.content === "string" && m.content.endsWith(TAIL) ? { ...m, content: ownWords(m.content) } : m));

export const personSaid = (messages: Message[]) => personTurns(messages).map((m) => String(m.content ?? "")).join("\n");
