import assert from "node:assert/strict";
import { gateLetters, letterSentences } from "./letter-gate";
import { unsaidDuesStop, unsaidPromise } from "./letter-promises";

const said = "Our side gate has been broken for a month. Write to the board.";
for (const s of [
  "I will also report the break-in to the police.",
  "If you do not answer by [date], I will file in small claims court.",
  "I will report this to the local health department.",
  "如果不答复，我会向州里投诉。",
]) assert.ok(unsaidPromise(s, said), s);
for (const s of [
  "I will report any new damage to the board.",
  "I will keep paying my regular dues.",
  "I am willing to talk once I have the records.",
  "The police were never called.",
]) assert.ok(!unsaidPromise(s, said), s);
assert.ok(!unsaidPromise("I will file in small claims court.", "If they ignore me I will sue in small claims."));

for (const s of ["I will stop paying dues until the gate is fixed.", "I am withholding my monthly assessments.", "在修好之前我将停付会费。"]) assert.ok(unsaidDuesStop(s, said), s);
for (const s of ["I will keep paying my dues.", "I will not stop paying my assessments.", "I will not pay the $400 charge."]) assert.ok(!unsaidDuesStop(s, said), s);
assert.ok(!unsaidDuesStop("I will withhold my dues.", "I stopped paying dues in May."));

// 进清单的原句留在信里；停付会费的直接没有。带空的打算也列。
const reply = `Here it is.\n\nDear Board,\n\nPlease fix the side gate. I will stop paying dues until it is fixed. If I hear nothing by [date], I will file in small claims court.\n\nSincerely,\n[Your name]`;
const got = gateLetters(reply, said);
assert.ok(!/stop paying/.test(got.text));
assert.ok(got.text.includes("If I hear nothing by [date], I will file in small claims court."));
assert.deepEqual(got.check, ["If I hear nothing by [date], I will file in small claims court."]);
assert.ok(letterSentences(reply).length);
console.log("letter-promises ok");
