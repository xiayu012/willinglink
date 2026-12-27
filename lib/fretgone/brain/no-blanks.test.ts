import assert from "node:assert/strict";
import { keepAmount, NO_BLANKS, noBlanks, signHere } from "./no-blanks";
import { ownLetter, sealLetter } from "./own-letter";

(async () => {
  assert.equal(signHere("Pay me.\n\nSincerely,\n\n______________________\nSignature\n\nFor the Board"), "Pay me.\n\nSincerely,\n\n[Your name and unit]\n\nFor the Board");
  assert.equal(signHere("**Hi.**\n\nThanks,\n[Your name]"), "Hi.\n\nThanks,\n[Your name]");
  assert.equal(signHere("Hi.\n\nSincerely,"), "Hi.\n\nSincerely,\n\n[Your name and unit]");
  assert.equal(keepAmount("your share is $[___]", "Please pay your share within 10 days."), "Please pay your share, $[amount], within 10 days.");
  assert.equal(keepAmount("I paid [amount].", "Please reimburse me by May 1."), "Please reimburse me $[amount] by May 1.");
  assert.equal(keepAmount("I paid [amount].", "I paid $400. Please reimburse me."), "I paid $400. Please reimburse me.");
  assert.equal(keepAmount("on [date]", "Please reimburse me."), "Please reimburse me.");

  const letter = "Subject: Snow removal\n\nDear Neighbor,\n\nSince [date], I have paid [plow company] $[___] to clear our driveway. Please pay your share by [date].\n\nSincerely,\n[Your name]";
  const text = `He still owes his part.\n\n${letter}\n\nDo you have the invoices?`;
  const reply = () => ({ text, state: { messages: [{ role: "user", content: "He will not pay for the plow." }, { role: "assistant", content: text }] }, steps: [] as string[], usd: 1 });
  const good = "Dear Neighbor,\n\nI have been paying to clear our shared driveway. Please pay your share within 10 days. I would like to settle this between us.\n\nSincerely,\n\n______________";
  let prompt = "";
  const out = await noBlanks(reply(), 1, "He will not pay for the plow. Give him 10 days.", async (p) => { prompt = p; return { text: good, usd: 0.5 }; });
  assert.ok(prompt.includes(NO_BLANKS) && prompt.includes("Give him 10 days"));
  assert.ok(out.text.startsWith("He still owes his part.") && out.text.endsWith("Do you have the invoices?"), out.text);
  assert.equal(ownLetter(out.text)?.subject, "Snow removal");
  assert.ok(ownLetter(out.text)?.body.includes("your share, $[amount], within 10 days"));
  assert.equal(out.state.messages[1].content, out.text, "会话里存的也换掉");
  assert.deepEqual([out.steps, out.usd], [["no-blanks"], 1.5]);
  // 原信的期限是空的：补一个“几天内”可以。
  assert.deepEqual((await noBlanks(reply(), 1, "He will not pay.", async () => ({ text: good, usd: 0 }))).steps, ["no-blanks"]);
  // 联系人不是签名，照样去掉。
  const other = "Dear Counsel,\n\nPlease write to [name, email, phone] about this from now on.\n\nSincerely,\n[Name], [Title]";
  assert.deepEqual((await noBlanks({ ...reply(), text: other }, 1, "x", async () => ({ text: "Dear Counsel,\n\nPlease write to the undersigned about this from now on.\n\nSincerely,\n[Name], [Title]", usd: 0 }))).steps, ["no-blanks"]);
  // 没人说过的数字、没答上、没有空：都用原来那封。
  const made = await noBlanks(reply(), 1, "He will not pay.", async () => ({ text: good.replace("within 10 days", "$450 by Friday"), usd: 0 }));
  assert.deepEqual([made.text, made.steps], [text, ["no-blanks:new-number"]]);
  assert.equal((await noBlanks(reply(), 1, "x", async () => null)).text, text);
  let asked = 0;
  const full = "Dear Board,\n\nPlease fix the gate this week.\n\nSincerely,\n[Your name]";
  await noBlanks({ ...reply(), text: full }, 1, "x", async () => { asked++; return null; });
  assert.equal(asked, 0, "只剩签名就不再叫模型");
  // 标了头尾的信（卷宗交的都是）：落款下面还有附件一行，改好也放得回去。
  const wrapped = `Here it is.\n\n${sealLetter("Subject: Fine\n\nDear Board,\n\nThe fine at [Address exactly as shown on the notice] is disputed. Please answer in writing.\n\nSincerely,\n[Your name]\n[Your email]\n\nEnclosure: the notice")}`;
  const sent = await noBlanks({ ...reply(), text: wrapped }, 1, "x", async () => ({ text: "Subject: Fine\n\nDear Board,\n\nThe fine is disputed. Please answer in writing.\n\nSincerely,\n[Your name]\n\nEnclosure: the notice", usd: 0 }));
  assert.ok(sent.steps.includes("no-blanks") && sent.text.includes("The fine is disputed"), `got ${sent.steps.join()} ${sent.text}`);
  console.log("no-blanks ok");
  process.exit(0);
})();
