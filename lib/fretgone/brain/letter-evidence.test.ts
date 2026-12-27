import assert from "node:assert/strict";
import { gateLetters } from "./letter-gate";
import { unsaidEvidence } from "./letter-promises";

const line = "I have dated photographs and will send them on request.";
const letter = `Dear Board,\n\nThe gate has been broken since March. ${line}\n\nSincerely,\nAna Li`;
const own = "The gate has been broken since March.";
assert.deepEqual(gateLetters(letter, own).check, [line]);
// 对方回信里要照片，不等于他有。
assert.deepEqual(gateLetters(letter, `${own}\n\nPlease send photos.`, "", new Set(), own).check, [line]);
assert.deepEqual(gateLetters(letter, `${own} I took pictures of it.`).check, []);
for (const s of ["We kept the receipts.", "Photos are attached.", "I can provide a video of the leak.", "我手里有照片，需要的话可以发给您。"]) assert.ok(unsaidEvidence(s, own), s);
for (const s of ["Please send me the photographs you took.", "I have not received a copy of the rule.", "I have a right to inspect the records.", "If you want photos, I will ask."]) assert.ok(!unsaidEvidence(s, own), s);
console.log("ok: letter evidence");
