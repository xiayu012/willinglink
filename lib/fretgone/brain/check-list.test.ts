import assert from "node:assert/strict";
import { linesInLetter, stillIn } from "./check-list";
import { gateLetters } from "./letter-gate";

// 收拾信时句子变了一点：清单跟着换成信里现在的写法，不掉。
assert.deepEqual(linesInLetter(["On [date], I asked the manager in writing for the gate code."], "Dear Board,\n\nI asked the manager in writing for the gate code. Please send it."), ["I asked the manager in writing for the gate code."]);
assert.deepEqual(linesInLetter(["1 asked twice about the pool."], "Dear Board,\n\nPlease fix the fence."), []);
// 填了空以后还算在信里。
assert.ok(stillIn("I first saw it on [date].", "Hello. I first saw it on March 3. Thanks."));
assert.ok(!stillIn("I first saw it on [date].", "Hello. Please fix it."));

// 带空的句子：说事实的要列，请对方办事的不用。
const said = "My ceiling is stained.";
const letter = "Dear Neighbor,\n\nI first noticed the stain on [date] and called a plumber. Please reply by [date] with your insurer.\n\nSincerely,\n[Your name]";
const lines = ["I first noticed the stain on [date] and called a plumber.", "Please reply by [date] with your insurer."];
assert.deepEqual(gateLetters(letter, said, "", new Set(lines)).check, [lines[0]]);
console.log("check-list ok");
