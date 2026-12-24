import assert from "node:assert/strict";
import { SIGNS, readSigns, type Sign } from "./signs";

(async () => {
  const keys = Object.keys(SIGNS) as Sign[];
  let asked: string[] = [];
  const got = await readSigns("I was fined.", "I was fined.", async (input, questions) => {
    assert.match(input, /What the person said:\nI was fined\./);
    asked = questions;
    return { p: questions.map((q) => (q === SIGNS.fined ? 0.9 : 0.4)), usd: 0.001 };
  });
  assert.deepEqual(got, { found: ["fined"], usd: 0.001 });
  // 只改别处行为的那几句没批，不问。
  assert.ok(asked.length === keys.length - 6 && !asked.includes(SIGNS.election) && !asked.includes(SIGNS.shut_out));
  assert.deepEqual((await readSigns("x", "x", async () => ({ p: null, usd: 0 }))).found, []);
  process.env.FRETGONE_SIGNS = "0";
  assert.deepEqual((await readSigns("x", "x", async () => assert.fail("off"))).found, []);
  console.log("ok: signs");
})();
