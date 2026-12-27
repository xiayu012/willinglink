import assert from "node:assert/strict";
import { settler } from "./settle-letter";

const letter = "Subject: Fence\n\nDear Board,\n\nPlease fix the fence by [date].\n\nSincerely,\n[Your name]";
type Reply = { text: string; usd?: number };
const gate = (unchecked = false) => (async (r: Reply) => ({ reply: { ...r, text: `I left out one thing.\n\n${r.text}`, usd: 0.01 }, blanks: 1, unchecked, check: [], removed: [] })) as never;
const fill = (async (r: Reply) => ({ ...r, text: r.text.replace(" by [date]", " soon") })) as never;

(async () => {
  const got = await settler(undefined, "The fence is broken.", gate(), fill)(letter);
  assert.ok(got.letter.startsWith("Subject: Fence") && got.letter.includes("Please fix the fence soon.") && !got.letter.includes("\u2063"), got.letter);
  assert.equal(got.note, "I left out one thing.");
  // 没核对成、出错：用原来那封。
  assert.equal((await settler(undefined, "x", gate(true), fill)(letter)).letter, letter);
  assert.equal((await settler(undefined, "x", (async () => { throw new Error("down"); }) as never, fill)(letter)).letter, letter);
  console.log("ok: settle-letter");
})();
