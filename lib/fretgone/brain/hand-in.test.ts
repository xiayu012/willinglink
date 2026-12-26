import assert from "node:assert/strict";
import { endsAt, handIn, LETTER_TOOL } from "./hand-in";
import { gateLetters, letterSentences } from "./letter-gate";
import { noBlanks } from "./no-blanks";
import { letterAt, letterSpan, letterWatch, ownLetter, sealed, sealLetter, unsealed } from "./own-letter";
import { joinReplies } from "./selfstep";
import { talkMatchesLetter } from "./talk-letter";
import { mailLetter } from "./web-path";

const state = (text: string) => ({ messages: [{ role: "user" as const, content: "What do I do?" }, { role: "assistant" as const, content: text }], drafts: [] });
const reply = (text: string) => ({ text, state: state(text), steps: [] as string[], usd: 0 });

(async () => {
  // 说明是批准的原句。
  assert.equal(LETTER_TOOL.function.description, "Write a letter for this person to check and send. Give who it goes to, the subject and the full text, in English.");

  // 两封真信（2026-12-26 手机走查）：落款没有“Thank you,”，对他说的话跟进了信里。
  const talk = "End the discussion, not necessarily the meeting.";
  const letter = "Subject: Your questions about the special assessment\n\nDear neighbor,\n\nThank you for raising your concerns about the proposed assessment.\n\nPlease send any further questions to the association’s regular contact address.\n\nThe Board of Directors";
  const tail = "I’ve also added a board-response tool and a management handover tool to your cart. The latter helps secure the accounts and records before your manager leaves.";
  const mixed = `${talk}\n\n${letter}\n\n${tail}`;
  assert.ok(ownLetter(mixed)!.body.includes("to your cart"), "原来就是这样混进去的");
  const got = await handIn(reply(mixed), 1, async () => ({ args: { to: "The homeowner", text: letter.split("\n\n").slice(1).join("\n\n") }, usd: 0.003 }));
  assert.ok(sealed(got.text));
  assert.equal(ownLetter(got.text)!.body.includes("cart"), false);
  assert.ok(ownLetter(got.text)!.body.endsWith("The Board of Directors"));
  assert.ok(unsealed(got.text).endsWith(tail) && got.text.startsWith(talk), "那几句留在话里，不丢");
  assert.equal(got.state.messages[1].content, got.text);
  assert.deepEqual([got.steps, got.usd], [["hand-in"], 0.003]);

  const office = "Subject: Follow-up on budget and charges\n\nHello,\n\nThanks for looking into this. Please respond with a list of the questionable charges.\n\nI’d like the board to have this information for its budget discussion. Thank you.";
  const more = "I’ve also added the board–management company feature to your cart; it can help you request a formal correction plan if needed.";
  const il = await handIn(reply(`Ask for a timeline.\n\n${office}\n\n${more}`), 1, async () => ({ args: { to: "the property manager", text: office }, usd: 0 }));
  const own = ownLetter(il.text)!;
  assert.ok(own.body.startsWith("Dear Property manager,"), own.body.slice(0, 40));
  assert.ok(own.body.endsWith("budget discussion. Thank you.") && own.subject === "Follow-up on budget and charges");

  // 小模型改了字、交错了信、没答：信照原文，一个字不用它的；对不上就原样放着。
  const reworded = await handIn(reply(mixed), 1, async () => ({ args: { to: "", text: `${letter}\nWith warm regards and best wishes` }, usd: 0 }));
  assert.ok(!reworded.text.includes("best wishes") && !ownLetter(reworded.text)!.body.includes("cart"));
  assert.equal((await handIn(reply(mixed), 1, async () => ({ args: { text: "Something else entirely.\nNot this letter." }, usd: 0 }))).text, mixed);
  assert.equal((await handIn(reply(mixed), 1, async () => null)).text, mixed);
  let asked = 0;
  await handIn(reply("Call them first."), 1, async () => { asked++; return null; });
  await handIn(got, 1, async () => { asked++; return null; });
  await handIn(reply("You can reply:\n\n> Subject: Lawn\n>\n> Dear Board,\n>\n> Please confirm.\n>\n> Thank you,\n\nKeep the emails."), 1, async () => { asked++; return null; });
  assert.equal(asked, 0, "没有信、或已经单独交过的，不问");
  assert.equal(endsAt("a\nDear Board,\nPay me.\nBo\nBye", 2, "Dear Board,\nPay me.\nBo"), 24);

  // 单独交的信后面每一步都照记号认：里面有几个落款、几行“Thank you.”都不影响。
  const odd = sealLetter("Subject: Gate\n\nHello,\n\nThank you.\n\nPlease fix the gate by [date].\n\nKeep a record of this request.\n\nBo", "Board of Directors");
  const whole = `It is ready.\n\n${odd}\n\nSend it today.`;
  const at = letterSpan(whole)!;
  assert.deepEqual(letterAt(whole), [at.start, at.end]);
  assert.ok(whole.slice(at.end).trim() === "Send it today.");
  assert.ok(ownLetter(whole)!.body.startsWith("Dear Board of Directors,") && ownLetter(whole)!.body.endsWith("Bo"));
  assert.ok(!/\u2063/.test(ownLetter(whole)!.body + ownLetter(whole)!.subject));
  assert.ok(letterSentences(whole).every((s) => !/\u2063/.test(s)));
  assert.ok(sealed(gateLetters(whole, "The gate is broken.", "", new Set()).text));
  assert.equal(mailLetter(whole).talk, "It is ready.\n\nSend it today.");
  assert.equal(joinReplies("Ask for it.", odd).split("\u2063\u2063\u2063").length, 2);
  assert.ok(sealed(joinReplies("Ask for it.", odd)));
  assert.ok(sealed(talkMatchesLetter(reply(whole), 1).text));
  const filled = await noBlanks(reply(`It is ready.\n\n${sealLetter("Subject: Gate\n\nDear Board,\n\nPlease fix the gate that [describe the problem] near [location].\n\nThank you,\nBo")}\n\nSend it today.`), 1, "The gate is broken.", async () => ({ text: "Subject: Gate\n\nDear Board,\n\nPlease fix the gate.\n\nThank you,\nBo", usd: 0 }) as never);
  assert.ok(sealed(filled.text) && filled.text.endsWith("Send it today."), filled.steps.join());
  assert.ok(sealLetter("Hello,\n\nHi.", "Management company, copied to the other board members").includes("Dear Management company,\n"));
  assert.ok(sealLetter("Hello,\n\nHi.", "Property manager and board members").includes("Dear Property manager and board members,\n"));
  assert.deepEqual(["Dear homeowner,", "Dear neighbor,", "Dear Homeowners Association Board,", "Dear Board of the Oak Owners’ Association,"].map((g) => letterWatch(`${g}\n\nHi.`, "board")), ["remind", "remind", true, true]);
  assert.equal(sealLetter(sealLetter("Dear Board,\nHi")), sealLetter("Dear Board,\nHi"));
  console.log("ok: hand-in");
})();
