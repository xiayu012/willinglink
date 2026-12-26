import assert from "node:assert/strict";
import { sameDate } from "./talk-letter";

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
console.log("talk-letter ok");
