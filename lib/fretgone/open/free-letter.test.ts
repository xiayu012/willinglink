import assert from "node:assert/strict";
import { addLawNotes, checkInput, checkLetter, looksLikeBoardNotice, shapeBody, strayContacts, writeLetter, type LetterInput } from "./free-letter";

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

// 法条段落：由代码按话题和州放进去，放在编号请求之前
const lawed = addLawNotes(good.body, ["tow", "solar", "bogus", "tow"], "Florida");
assert.deepEqual(lawed.cited, ["tow", "solar"]);
assert.ok(lawed.body.indexOf("§715.07(2)(a)") > lawed.body.indexOf("Dear Board") && lawed.body.indexOf("§715.07(2)(a)") < lawed.body.indexOf("1. The reason"));
assert.ok(lawed.body.includes("§163.04(2)"));
const fh = addLawNotes(good.body, ["fine_hearing", "rental", "modification_review"], "California");
assert.deepEqual(fh.cited, ["fine_hearing", "rental", "modification_review"]);
assert.ok(fh.body.includes("§5855") && fh.body.includes("§4741") && fh.body.includes("§4765"));
assert.deepEqual(addLawNotes(good.body, ["fine_hearing"], "Florida"), { body: good.body, cited: [] }); // 佛州公寓和 HOA 规则不同，不放
assert.deepEqual(addLawNotes(good.body, ["tow"], "Ohio"), { body: good.body, cited: [] });
assert.deepEqual(addLawNotes(good.body, ["tow"]), { body: good.body, cited: [] });
assert.deepEqual(addLawNotes(good.body, "tow", "Florida"), { body: good.body, cited: [] });
assert.equal(addLawNotes("one paragraph only", ["records"], "California").body.startsWith("one paragraph only\n\nUnder California Civil Code §5200"), true);

// 输入检查
assert.match(checkInput({ ...input, situation: "short" }) || "", /a bit more/);
assert.match(checkInput({ ...input, situation: "x".repeat(3001) }) || "", /too long/);
assert.equal(checkInput(input), null);

// 硬检查
assert.deepEqual(checkLetter(good, input, replyBy), []);
assert.deepEqual(checkLetter({ ...good, body: good.body.replace(replyBy, "soon") }, { ...input, to: "owners" }, replyBy), []); // 给全体业主的通告不强求回复期限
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
    return calls === 1 ? { refuse: false, reason: "", subject: good.subject, body: good.body + " Civil Code §4765." } : { refuse: false, reason: "", ...good, topics: [] };
  });
  assert.equal(retry.ok, true);
  const withLaw = await writeLetter({ ...input, state: "California" }, async () => ({ refuse: false, reason: "", ...good, topics: ["records"] }));
  assert.ok(withLaw.ok && withLaw.letter.cited?.[0] === "records" && withLaw.letter.body.includes("§5200(a)(4)"));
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
  const ownersOut = await writeLetter({ ...input, to: "owners" }, async (i) => { assert.equal(i.to, "owners"); return { refuse: false, reason: "", ...good, topics: [] }; });
  assert.equal(ownersOut.ok, true);
  assert.equal(looksLikeBoardNotice("We are the board and need to notify all owners of the annual meeting on January 20"), true);
assert.equal(looksLikeBoardNotice("I am on the board and need to tell all owners the water will be shut off Tuesday"), true);
assert.equal(looksLikeBoardNotice("The board denied my fence request in October"), false);
assert.equal(looksLikeBoardNotice("The board wants to tell owners the dues will go up 5 percent next year"), true);
assert.equal(looksLikeBoardNotice("I am the board secretary and need to send the minutes to all owners"), true);
assert.equal(looksLikeBoardNotice("We are the board and need an owner to remove their unapproved shed"), false);
assert.equal(looksLikeBoardNotice("I want to tell the board about the owners parking problem"), false);
console.log("free letter ok");
}
main().catch((e) => { console.error(e); process.exit(1); });

// 写信前补问（2026-12-18）：最多两句、必须是问句、不要太长太短；情况太短或模型出错就一句不问。
import { askableQuestions, attachList, missingQuestions } from "./free-letter";
(async () => {
  assert.deepEqual(askableQuestions({ questions: ["What do you want the board to do about it?", "When did the leak start?", "A third question that should be dropped?"] }), ["What do you want the board to do about it?", "When did the leak start?"]);
  assert.deepEqual(askableQuestions({ questions: ["not a question", "Too short?", 42, null] }), []);
  assert.deepEqual(askableQuestions(null), []);
  const story = "The board has ignored my repair request for the front gate for three months and nobody answers my emails.";
  assert.deepEqual(await missingQuestions(story, async () => ({ questions: ["What do you want the board to do by when?"] })), ["What do you want the board to do by when?"]);
  assert.deepEqual(await missingQuestions("short", async () => ({ questions: ["Should never be asked?"] })), []);
  assert.deepEqual(await missingQuestions(story, async () => { throw new Error("boom"); }), []);
  assert.deepEqual(attachList(["Photos of the damage", "The notice you received", "Call 555-123-4567 now", "x", "ab", "A very long sentence that goes on and on and on past the limit of nine words", "Your earlier emails", "The rule you are asking about", "One more thing here"]), ["Photos of the damage", "The notice you received", "Your earlier emails", "The rule you are asking about"]);
  assert.deepEqual(attachList("nope"), []);
  console.log("free letter ask ok");
})();
