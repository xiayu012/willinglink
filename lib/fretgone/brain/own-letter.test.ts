import assert from "node:assert/strict";
import { honest } from "./claimed";
import { ownLetter } from "./own-letter";

// 信里业主说自己做过的事，不是 AI 吹牛（二号笔记的两个样例句）。
const letter = "Subject: Gate fob\n\nDear Board,\nOn May 3 I emailed you about my gate fob.\nI have filed a written request and had no answer.\n\nThank you,\n[Your name]\nUnit 4";
const reply = `I've sent it to the board.\n\n${letter}\n\nI put a letter in your cart.`;
const out = honest(reply, [], [], false, true);
assert.ok(out.includes(letter), out);
// 信外面的照查。
assert.ok(!out.includes("I've sent it") && out.includes("Nothing has been sent yet"));

assert.deepEqual(ownLetter(reply), { subject: "Gate fob", body: letter.replace("Subject: Gate fob\n\n", "") });

// selfstep 测试里的样例：没有主题行。
assert.deepEqual(ownLetter("Here is the message.\n\nDear Board,\nMy gate fob was turned off. Please turn it back on.\n\nThank you,"),
  { subject: "A written request", body: "Dear Board,\nMy gate fob was turned off. Please turn it back on.\n\nThank you," });

// 落款后的聊天话和脚注不进信。
const tail = ownLetter("Dear Board,\nPlease send the records.\nThank you.\n\nSincerely,\n\nJane Doe\n\nSend it by certified mail.\n\nI left out the exact time limit because I have not read the text for it. Ask me to look it up and I will.");
assert.equal(tail?.body, "Dear Board,\nPlease send the records.\nThank you.\n\nSincerely,\n\nJane Doe");

// 认不出落款就当没有信。
assert.equal(ownLetter("Dear Board,\nPlease fix the gate. Let me know if you want changes."), undefined);
assert.equal(ownLetter("Ask the board in writing. Thank you."), undefined);
console.log("ok: own-letter");
process.exit(0);
