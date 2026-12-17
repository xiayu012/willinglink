import assert from "node:assert/strict";
import { checkInput, checkLetter, shapeBody, strayContacts, writeLetter, type LetterInput } from "./free-letter";

const input: LetterInput = { situation: "The board denied my fence request in October without a reason and says I cannot appeal. I want the reason in writing and a review.", to: "board", name: "Ana", home: "12 Elm St", today: "2026-12-17" };
const replyBy = "December 31, 2026";
const good = {
  subject: "Request for the reason and a review of the fence denial",
  body: `Dear Board,\n\nI am Ana at 12 Elm St. In October the board denied my fence request without giving a reason, and I was told I cannot appeal.\n\nI ask for the following:\n1. The reason for the denial, in writing.\n2. The procedure to ask the board to review the decision.\n3. A date when the board will review it.\n\nPlease reply in writing by ${replyBy}.\n\nThank you,\nAna`,
};

// 一整段的信拆成行
const flat = "I am writing as the owner of 12 Elm St regarding my fence request. 1. Provide the specific reason for the denial in writing. 2. Schedule a review of my fence request by the board at its next meeting. Please provide a written reply by December 31, 2026. Thank you for your time. Sincerely, Test Owner";
assert.equal(shapeBody(flat), "I am writing as the owner of 12 Elm St regarding my fence request.\n\n1. Provide the specific reason for the denial in writing.\n2. Schedule a review of my fence request by the board at its next meeting.\n\nPlease provide a written reply by December 31, 2026. Thank you for your time.\n\nSincerely,\nTest Owner");
assert.equal(shapeBody("Dear Board, I am writing about the fee.\n\n1. Explain it.\n2. Remove it.\n\nPlease reply.\n\nSincerely,\nAna"), "Dear Board,\n\nI am writing about the fee.\n\n1. Explain it.\n2. Remove it.\n\nPlease reply.\n\nSincerely,\nAna");
assert.equal(shapeBody(good.body), good.body); // 已有换行的不动
assert.equal(shapeBody("No list here at all, just a sentence."), "No list here at all, just a sentence.");

// 输入检查
assert.match(checkInput({ ...input, situation: "short" }) || "", /a bit more/);
assert.match(checkInput({ ...input, situation: "x".repeat(3001) }) || "", /too long/);
assert.equal(checkInput(input), null);

// 硬检查
assert.deepEqual(checkLetter(good, input, replyBy), []);
assert.ok(checkLetter({ ...good, body: good.body.replace(replyBy, "soon") }, input, replyBy).some((p) => /written reply by/.test(p)));
assert.ok(checkLetter({ ...good, body: good.body + " See Civil Code §4765." }, input, replyBy).some((p) => /legal/.test(p)));
assert.ok(checkLetter({ ...good, body: good.body + " We may sue." }, input, replyBy).some((p) => /legal/.test(p)));
assert.ok(checkLetter({ ...good, body: good.body + " Call [phone]." }, input, replyBy).some((p) => /brackets/.test(p)));
assert.ok(checkLetter({ ...good, body: good.body + " Write to bob@example.com" }, input, replyBy).some((p) => /contact details/.test(p)));
assert.ok(checkLetter({ ...good, body: "**Dear Board**\n" + good.body }, input, replyBy).some((p) => /markdown/.test(p)));
assert.deepEqual(strayContacts("mail ana@x.com now", "I am ana@x.com"), []);

async function main() {
  // 第一次不合格，带着问题再来一次
  let calls = 0;
  const seen: (string[] | undefined)[] = [];
  const retry = await writeLetter(input, async (_i, _r, fix) => {
    calls++;
    seen.push(fix);
    return calls === 1 ? { refuse: false, reason: "", subject: good.subject, body: good.body + " Civil Code §4765." } : { refuse: false, reason: "", ...good };
  });
  assert.equal(retry.ok, true);
  assert.equal(calls, 2);
  assert.equal(seen[0], undefined);
  assert.ok((seen[1] || []).some((p) => /legal/.test(p)));
  // 两次都不合格就失败
  const fail = await writeLetter(input, async () => ({ refuse: false, reason: "", subject: "x", body: "short" }));
  assert.equal(fail.ok, false);
  // 模型拒绝
  const refused = await writeLetter(input, async () => ({ refuse: true, reason: "Call 911 first.", subject: "", body: "" }));
  assert.deepEqual(refused, { ok: false, error: "Call 911 first." });
  // 模型抛错或没 key
  assert.equal((await writeLetter(input, async () => { throw new Error("boom"); })).ok, false);
  assert.equal((await writeLetter(input, async () => null)).ok, false);
  // 输入太短根本不调模型
  let called = false;
  await writeLetter({ ...input, situation: "hi" }, async () => { called = true; return null; });
  assert.equal(called, false);
  console.log("free letter ok");
}
main().catch((e) => { console.error(e); process.exit(1); });
