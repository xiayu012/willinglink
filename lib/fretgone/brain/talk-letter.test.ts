import assert from "node:assert/strict";
import { sealLetter } from "./own-letter";
import { noFillAsk, onlyWhatLetterHas, sameDate } from "./talk-letter";

const letter = (body: string) => `Dear Board,\n\n${body}\n\nSincerely,\n[Your name]`;
const one = letter("The stair light has been out since October. Please fix it, and tell me in writing by January 11, 2027 when that will be.");
const said = (talk: string, l = one) => sameDate(`${talk}\n\n${l}`);

// 同一个期限：回话里换成信里那一天，信不动。
assert.equal(said("It asks them to fix the light and to give a written date by January 8, 2027."), `It asks them to fix the light and to give a written date by January 11, 2027.\n\n${one}`);
assert.ok(said("Here it is. The letter says you will follow up if they don't answer by January 1.").includes("by January 11, 2027."));
assert.ok(said("信里要求他们在 1 月 8 日前书面回复。").startsWith("信里要求他们在 1 月 11 日前"));
// 认不准的不动。
for (const talk of [
  "One part of the law changes on January 1, 2027.",
  "The new complaint process starts by January 1, 2027.",
  "It asks them to answer by March 1, 2027.",
]) assert.equal(said(talk), `${talk}\n\n${one}`);
const two = letter("Please fix it by January 11, 2027, and send the invoice by January 20, 2027.");
assert.equal(said("It asks for a reply by January 8, 2027.", two), `It asks for a reply by January 8, 2027.\n\n${two}`);
assert.equal(sameDate("It asks for a reply by January 8, 2027."), "It asks for a reply by January 8, 2027.");
// 讲信的句子里有信上没有的天数、条号、年限：删这一句；不讲信的话不动。
const now = Date.parse("2026-12-26T20:00:00Z");
const only = (talk: string, l = one) => onlyWhatLetterHas(`${talk}\n\n${l}`, [], now);
assert.equal(only("Here it is. It asks them to fix the light within 7 days. Add your name."), `Here it is. Add your name.\n\n${one}`);
assert.equal(only("The letter cites Fla. Stat. 720.303. Add your name."), `Add your name.\n\n${one}`);
assert.equal(only("信里要求他们 7 天内回复。寄出前请签名。"), `寄出前请签名。\n\n${one}`);
assert.equal(only("Here it is.\n\nIt asks for records from the past 3 years:\n- the budget\n- the bank statements\n\nAdd your name."), `Here it is.\n\nAdd your name.\n\n${one}`);
// 信里有的（按日子算出来的天数也算有）留着。
for (const talk of [
  "It asks them to fix the light and reply by January 11, 2027.",
  "It gives them 14 days to answer.",
  "State law gives the board 10 business days. It says so in Fla. Stat. 720.303.",
  "If they don't answer within 45 days, tell me.",
]) assert.equal(only(talk), `${talk}\n\n${one}`);
assert.equal(only("It asks for a reply within 7 days.", "No letter here."), "It asks for a reply within 7 days.\n\nNo letter here.");
console.log("talk-letter ok");

// 信里的空都填好了（只剩签名）：叫他去填空的话去掉，同一句里别的交代留着；还有空的照说（2026-12-28 外墙板、斧头案）。
{
  const letter = (body: string) => sealLetter(`Subject: Siding\n\nDear Board,\n\n${body}\n\nSincerely,\n[Your name and unit]`), full = letter("Please confirm in writing.");
  const en = noFillAsk(`Fill in the brackets and check each letter before sending. Send it after you fill in the brackets, and don't pay any fee. Please complete the blanks.\n\n${full}`);
  assert.ok(en.startsWith("Check each letter before sending. Send it, and don't pay any fee."), en);
  assert.ok(!/bracket|blanks/i.test(en) && en.endsWith(full));
  const zh = noFillAsk(`请把下面这封信（英文，需要填写括号中的信息）发给业委会。\n1. 你填上空白后寄出，并保留凭证。\n2. 请填好括号里的内容。\n\n${full}`);
  assert.ok(zh.startsWith("请把下面这封信（英文）发给业委会。\n1. 你寄出，并保留凭证。\n\n"), zh);
  // “请填好空格后，用邮件寄出”只去掉半句时曾剩下“请，用邮件”（2026-12-28 斧头案）。
  for (const x of ["请填好括号里的内容后，用邮件寄给警长。", "请填好空格，用邮件寄给警长。"]) assert.ok(noFillAsk(`我写好了信，${x}\n\n${full}`).startsWith("我写好了信，请用邮件寄给警长。"), noFillAsk(`${x}\n\n${full}`).slice(0, 60));
  const open = `Fill in the brackets.\n\n${letter("You owe me $[amount] for the door.")}`;
  assert.equal(noFillAsk(open), open);
}
