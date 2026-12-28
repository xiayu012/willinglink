import assert from "node:assert/strict";
import { ANSWERS_LABEL, PHOTO_LABEL, REPLY_LABEL, ASK_LINE, ownWords, SELF_LINE, withSelfLine } from "./own-words";
import { gateLetters } from "./letter-gate";
import { gateReply, hisWords, UNCHECKED, newInMail, mailLetter, mailWatch, wroteThemselves, mailCame, onlyHello, mailRelated, mailThread, fixedReply, heardFrom, pureThanks, recentTalk, takesCaseFile } from "./web-path";




// 邮件：背景里我们发过的信和查到的情况不算他说的；他以前写的和这次新写的才算。
const mailed = "What we know about them:\nThe board fined unit 9.\n\nOur emails with them, oldest first:\nThey wrote (Gate):\nMy fob stopped on May 3.\n---\nWe sent (Re: Gate):\nYou were sent a violation notice.\n\nWhat they just wrote:\nRe: Gate\n\nStill off today.\n\nOn Tue, Dec 22, FretGone wrote:\n> You paid $500.";
const mine = wroteThemselves(mailed);
assert.ok(mine.includes("May 3") && mine.includes("Still off") && !/fined|violation notice|\$500/.test(mine), mine);
assert.equal(wroteThemselves("Water is leaking."), "Water is leaking.");
assert.equal(newInMail("Re: your message about the gate fob that stopped working\n\nThanks!\n\n-- \nDana Reyes, 14 Elm Street\nOn Tue, Dec 22, FretGone wrote:\n> Here is your letter."), "Thanks!");
assert.deepEqual(mailLetter("Send this.\n\nSubject: Gate fob\n\nDear Board,\nPlease turn it on.\n\nThank you,\n[Your name]\n\nKeep a copy."), { own: { subject: "Gate fob", body: "Dear Board,\nPlease turn it on.\n\nThank you,\n[Your name]" }, talk: "Send this.\n\nKeep a copy." });
// 上线抽问的那种：只有主题行，没有称呼和落款，后面问他一句。
assert.deepEqual(mailLetter("Send this to the manager:\n\nSubject: Gate fob for unit 12\n\nMy gate fob stopped working. Please restore it.\n\nWas it turned off over a fine?"), { own: { subject: "Gate fob for unit 12", body: "My gate fob stopped working. Please restore it." }, talk: "Send this to the manager:\n\nWas it turned off over a fine?" });
assert.deepEqual(mailLetter("Send this:\n\nSubject: Gate fob\n\nPlease restore it.\n\n[Your name], Unit 12\n\nArizona's statutes do not settle this, so the letter asks for the basis.\n\nOne question: was it a fine? If so, I'll add it."), { own: { subject: "Gate fob", body: "Please restore it.\n\n[Your name], Unit 12" }, talk: "Send this:\n\nArizona's statutes do not settle this, so the letter asks for the basis.\n\nOne question: was it a fine? If so, I'll add it." });
assert.deepEqual(mailLetter("Ask the board in writing."), { talk: "Ask the board in writing." });
// 上线抽问（2026-12-24）：没有主题行，“To the Board” 起头，落款只是姓名房号，前后用 --- 隔开。
assert.deepEqual(mailLetter('Send this with the subject "Fence fine".\n\n---\n\nTo the Board of Directors, [HOA name]\n\nI dispute the fine.\n\nSam Lee, 12 Palm Way\n\n---\n\nDid you get a notice?'), { own: { subject: "Fence fine", body: "To the Board of Directors\n\nI dispute the fine.\n\nSam Lee, 12 Palm Way" }, talk: 'Send this with the subject "Fence fine".\n\nDid you get a notice?' });
assert.deepEqual(mailLetter("To the board you should write first."), { talk: "To the board you should write first." });

assert.equal(mailWatch("My fob stopped.", "Send it with that subject line and copy the board president."), true);
assert.equal(mailWatch("My tree fell.", "Send this to your neighbor, and copy no one."), "remind");
assert.equal(mailWatch("My fob stopped.", "Keep a copy."), "remind");
assert.equal(mailWatch("Dear Neighbor,\nHi.", "Copy the board."), "remind");

const post = "My HOA turned off my gate fob and nobody answers my emails.";

const state = { drafts: [], messages: [{ role: "user" as const, content: post }, { role: "user" as const, content: SELF_LINE }, { role: "assistant" as const, content: "Dear Board,\nYou sent me a violation notice.\n\nThank you," }] };
assert.equal(hisWords(state), post);
// 那一句跟在他的话后面一起发时，认“他说过的话”照样只剩他自己打的。
assert.equal(hisWords({ drafts: [], messages: [{ role: "user", content: withSelfLine(post) }] }), post);
assert.equal(ownWords(`${post}\n\n${SELF_LINE}`), post);
assert.equal(ownWords(post), post);
// 照片、表态、回信那几步：通知后半段的真材料算证据，附的那封原信不算。
const told = (label: string, facts: string) => ({ role: "user" as const, content: `This is an automatic notice, not typed by the person: something came in.\n\nDear Board,\nI always pay on time.\n\n${label}\n\n${facts}` });
const seen = hisWords({ drafts: [], messages: [{ role: "user", content: post }, told(PHOTO_LABEL, "1. Dec 24, 2026, 1:40 PM: padlock"), told(ANSWERS_LABEL, "Reopen: 15"), told(REPLY_LABEL, "The board meets January 19.")] });
assert.ok(seen.startsWith(post) && seen.includes("padlock") && seen.includes("Reopen: 15") && seen.includes("January 19") && !seen.includes("always pay"));
assert.equal(gateLetters("Dear Board,\nThe door was locked on December 24, 2026. You meet on January 19.\n\nThank you,\n[Your name]", seen).blanks, 0);
const flag = async (said: string, list: string[]) => { assert.equal(said, post); return { flagged: new Set(list.filter((x) => x.includes("violation"))), usd: 0.001, ok: true }; };
const fail = async () => ({ flagged: new Set<string>(), usd: 0, ok: false });
(async () => {
  const unsure = await gateReply({ text: state.messages[2].content, state: structuredClone(state), steps: [] }, 1, fail);
  assert.ok(unsure.unchecked && unsure.reply.text.startsWith(UNCHECKED.en) && unsure.reply.text.endsWith(state.messages[2].content));
  const got = await gateReply({ text: state.messages[2].content, state, steps: [], usd: 0.01 }, 1, flag);
  // 他没说过的句子留在信里，交给页面请他核对。
  assert.ok(got.reply.text.includes("violation") && (got.reply.steps as string[]).includes("letter-check:1"));
  assert.deepEqual(got.check, ["You sent me a violation notice."]);
  assert.ok(!got.unchecked && Math.abs(got.reply.usd! - 0.011) < 1e-9);
// 替他补的那句不算他说过的话，给模型的原句一个字不差。
assert.deepEqual(ASK_LINE, { en: "What are my rights, and what should I do first?", zh: "我该怎么办？" });
for (const said of [post, "物业收了我两次滞纳金。"]) assert.equal(ownWords(`${said}\n\n${/[\u4e00-\u9fff]/.test(said) ? ASK_LINE.zh : ASK_LINE.en}`), said);
assert.equal(hisWords({ drafts: [], messages: [{ role: "user", content: `${post}\n\n${ASK_LINE.en}` }] }), post);
{
  assert.deepEqual([["Fine", false], ["Fine", true], ["Re: Fine", false], ["回复：罚款", false]].map(([s, h]) => mailRelated(s as string, h as boolean)), [false, true, true, true]);
  assert.equal(mailThread("Re: Fwd: Fine for my  fence [FG-ES-4zi18sai]"), mailThread("fine for my fence"));
  const first = "Leak\n\nThe roof leaks into my unit.";
  const next = "Re: Leak\n\nThey said no.\n\nOn Mon, Dec 1, 2026 FretGone wrote:\n> old letter";
  assert.equal(mailCame(first, false), first);
  assert.equal(mailCame(next, false), next);
  assert.equal(mailCame(next, true), "Re: Leak\n\nThey said no.");
  const fwd = "Fwd: Notice\n\nsee below\n\n-----Original Message-----\nYou are fined $100.";
  assert.equal(mailCame(fwd, true), fwd);
  assert.deepEqual(["hi", "Hello there!", "你好。", "Hi, can they fine me?", "你好，能罚我吗"].map(onlyHello), [true, true, true, false, false]);
  assert.deepEqual(["Thanks!", "ok, thank you so much", "收到，谢谢", "好的收到", "ok", "sounds good", "ok send it", "thanks, but they fined me again", "谢谢，可是又罚了"].map(pureThanks), [true, true, false, true, false, false, false, false, false]);
  assert.deepEqual([fixedReply("gracias", true), fixedReply("hi", false), fixedReply("Thanks", false)], [undefined, undefined, "NOTHING"]);
  assert.match(fixedReply("谢谢", true)!, /不客气/);
  // 我们正等他答的时候，“Perfect, thanks!”是在点头，不能回“不客气”；中文对话里说 thanks，回中文。
  for (const last of ["Do you want us to send it?", "We can send this letter for you. If you want that, say so.", "要的话说一声。"]) for (const web of [true, false]) assert.equal(fixedReply("Perfect, thanks!", web, { last }), undefined, last);
  assert.match(fixedReply("Perfect, thanks!", true, { last: "The rule says ten days." })!, /^You're welcome/);
  assert.match(fixedReply("thanks", true, { last: fixedReply("thanks", true)!, lang: "zh" })!, /不客气/);
  assert.equal(fixedReply("ok thanks", true, { lang: "es" }), undefined);
  // 正在出事也走正路。
  const leak = "Water is leaking through my ceiling right now";
  assert.deepEqual([takesCaseFile({ fresh: leak, done: false }), takesCaseFile({ fresh: leak, done: true }), takesCaseFile({ fresh: "hola", done: false })], [true, false, false]);
  // 几只手认的“他说过”：长信不截、文件算；对方的回信、引用的旧信、我们发过的不算。
  const long = `${"The gate is broken. ".repeat(400)}I am Jane Lee, jane@lee.com.`;
  const before = { drafts: [], messages: [{ role: "user" as const, content: long.slice(0, 6000) }, { role: "assistant" as const, content: "Write to ours@x.com" }] };
  assert.equal(heardFrom(before, long), long);
  assert.equal(heardFrom(undefined, "Ask them.\n\nr.txt: Unit 1, Ann Bo, ann@x.com"), "Ask them.\n\nr.txt: Unit 1, Ann Bo, ann@x.com");
  assert.equal(heardFrom(before, "The answer that came back to the letter:\nWrite to me at boss@y.com"), long.slice(0, 6000).trim());
  assert.doesNotMatch(heardFrom({ drafts: [], messages: [{ role: "user", content: mailed.replace("You were sent", "Mail ours@x.com. You were sent") }] }, "Re: Gate\n\nsend it to b@z.com\n\nOn Tue, Dec 22, FretGone wrote:\n> ours@x.com", true), /ours@x/);
  assert.match(recentTalk([{ role: "user", content: leak }, { role: "tool", content: "x" }, { role: "assistant", content: "Shut the water." }]), /^They: Water is leaking[\s\S]*You: Shut the water\.$/);
}
console.log("ok: web-path");
  process.exit(0);
})();
