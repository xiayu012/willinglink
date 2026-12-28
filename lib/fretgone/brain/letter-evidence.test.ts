import assert from "node:assert/strict";
import { doubtKey, gateLetters } from "./letter-gate";
import type { judgeSentences } from "./letter-judge";
import { sealLetter } from "./own-letter";
import { gateReply } from "./web-path";
import { unsaidEvidence } from "./letter-promises";

const line = "I have dated photographs and will send them on request.";
const letter = `Dear Board,\n\nThe gate has been broken since March. ${line}\n\nSincerely,\nAna Li`;
const own = "The gate has been broken since March.";
// 判断模型说没说过的那种情形；它说得出处的留下，见 true-facts.test.ts。
const gone = () => true, now = new Date();
const gate = (text: string, words: string, mine = words) => gateLetters(text, words, "", new Set(), mine, now, gone);
const cut = gate(letter, own);
assert.deepEqual(cut.removed, [line]);
assert.equal(cut.text, "Dear Board,\n\nThe gate has been broken since March.\n\nSincerely,\nAna Li");
// 指着删掉那句说的下一句一起删；单独成段的整段没了，不留空档。
assert.equal(gate(letter.replace(line, `\n\n${line} They show the damage.\n\nPlease fix it.`), own).text, "Dear Board,\n\nThe gate has been broken since March.\n\nPlease fix it.\n\nSincerely,\nAna Li");
// 2026-12-27 线上的中文那句。
const zh = gate(sealLetter("尊敬的董事会：\n\n大门从三月起就坏了。我有带日期的照片。请尽快修理。\n\n此致\n李安"), "大门三月就坏了");
assert.deepEqual(zh.removed, ["我有带日期的照片。"]);
assert.ok(!zh.text.includes("照片") && zh.text.includes("请尽快修理"), zh.text);
// 对方回信里要照片，不等于他有。
assert.deepEqual(gate(letter, `${own}\n\nPlease send photos.`, own).removed, [line]);
// 他说过的留下。
assert.ok(gate(letter, `${own} I took pictures of it.`).text.includes(line));
assert.ok(gate(sealLetter("尊敬的董事会：\n\n我有带日期的照片。请尽快修理。\n\n此致\n李安"), "大门坏了，我拍了照片").text.includes("我有带日期的照片"));
// 回话里告诉他删了什么；卷宗里他早先说过的也算。
const state = (entries: string[]) => ({ messages: [{ role: "user" as const, content: own }], drafts: [], matter: { point: "p", entries } });
const none: typeof judgeSentences = async (_said, _list, more) => ({ flagged: new Set<string>(), unsaid: new Set((more?.doubts ?? []).map(doubtKey)), ok: true, usd: 0 });
void (async () => {
  const told = await gateReply({ text: letter, state: state([]), steps: [] as string[] }, 0, none);
  assert.ok(told.reply.text.startsWith("I left out ") && told.reply.text.includes(line), told.reply.text);
  assert.ok(told.reply.steps.includes("letter-cut:1"));
  // 提示挨着信，不抢在答案前头。
  const S = "\u2063", answered = await gateReply({ text: `Not yet.\n\n${S}${S}${S}\n${letter}\n${S}${S}`, state: state([]), steps: [] as string[] }, 0, none);
  assert.ok(answered.reply.text.startsWith("Not yet.\n\nI left out "), answered.reply.text);
  const kept = await gateReply({ text: letter, state: state(['Came in:\n"""\nI have photos of the gate.\n"""']), steps: [] as string[] }, 0, none);
  assert.deepEqual(kept.removed, []);
  const theirs = await gateReply({ text: letter, state: state(['Came in:\n"""\nThe answer that came back to the letter:\nSend photos.\n"""']), steps: [] as string[] }, 0, none);
  assert.deepEqual(theirs.removed, [line]);
  console.log("ok: letter evidence");
})();
for (const s of ["We kept the receipts.", "Photos are attached.", "I can provide a video of the leak.", "我手里有照片，需要的话可以发给您。"]) assert.ok(unsaidEvidence(s, own).length, s);
for (const s of ["Please send me the photographs you took.", "I have not received a copy of the rule.", "I have a right to inspect the records.", "If you want photos, I will ask.", "I will send you photos as the work goes on."]) assert.ok(!unsaidEvidence(s, own).length, s);
