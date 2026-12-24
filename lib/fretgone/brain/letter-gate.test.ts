import assert from "node:assert/strict";
import { gateLetters, HAPPENED } from "./letter-gate";
import { ownLetter } from "./own-letter";

const wrap = (body: string) => `Here is the message.\n\nSubject: About our home\n\nDear Board,\n${body}\n\nThank you,\n[Your name]`;
const run = (body: string, said: string) => gateLetters(wrap(body), said);

// f20 三个真例子（电脑串转述）。
const one = run("I am replying to the violation notice you sent on December 23, 2026.\nPlease send me the rule you rely on.", "The HOA manager yelled at me about my trash cans.");
assert.ok(one.text.includes(HAPPENED) && !/violation notice|December/.test(one.text), one.text);
assert.ok(one.text.includes("Please send me the rule you rely on."));
const two = run("I am asking as a person with a disability to keep my dog. I can give you a letter from my health care provider.", "My daughter has a dog and the HOA wants it gone.");
assert.ok(!/disability|health care/.test(two.text) && two.text.includes(HAPPENED), two.text);
assert.equal(two.blanks, 1);
const three = run("President Smith told me the fee is $1,000.\nPlease ask the president to answer by January 7, 2027.", "I am the new treasurer. What does our insurance cover?");
assert.ok(!/Smith|1,000|January|resident\b/.test(three.text.replace(/\[[^\]]*\]/g, "")), three.text);

// 他说过的照留。
const kept = run("I paid the $250 fine on March 3.\nPlease send me a receipt for Unit 12.", "I paid a $250 fine on March 3 and they gave no receipt. I am in unit 12.");
assert.deepEqual([kept.blanks, kept.text], [0, wrap("I paid the $250 fine on March 3.\nPlease send me a receipt for Unit 12.")]);
// 法条引用不归这里；章程条款号没说过就留空。
const law = run("Please follow Fla. Stat. §720.303(4).\nPlease follow Section 4.2 of the CC&Rs.", "Florida HOA.");
assert.ok(law.text.includes("§720.303(4)") && law.text.includes("Section [number] of the CC&Rs"), law.text);
// 引用块里的信照查，信外面的话不动。
const quoted = gateLetters("I sent nothing yet.\n\n> Dear Board,\n> I was told the board voted to fine me.\n> Thank you,", "My fob is off.");
assert.ok(quoted.text.startsWith("I sent nothing yet.\n\n> Dear Board,\n> " + HAPPENED), quoted.text);
assert.ok(ownLetter(quoted.text));
// 线上实测查出的三处误抹（2026-12-24）：分位、“Under Fla.”、部门名里的 Mobile Homes。
{
  const letter = (s: string) => gateLetters(`Subject: x\n\nDear Board,\n\n${s}\n\nSincerely,\n[Your name]`, "I got a $100 fine. I am in Florida.").text.split("\n")[4];
  for (const s of ["Please withdraw the $100.00 fine.", "Under Fla. Stat. §718.111(12), records are open.", "Send it to the Division of Condominiums, Timeshares, and Mobile Homes."]) assert.equal(letter(s), s);
  assert.equal(letter("Please refund the $250.00 charge."), "Please refund the [amount] charge.");
}
console.log("ok: letter-gate");
process.exit(0);
