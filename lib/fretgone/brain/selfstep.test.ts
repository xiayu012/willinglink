import assert from "node:assert/strict";
import { holdsLetter, needsStep, SELF_LINE, selfstep } from "./selfstep";

type R = Parameters<typeof needsStep>[0];
const reply = (text: string, more: Partial<R> = {}) => ({ text, steps: [], drafts: [], offers: [], state: { messages: [], drafts: [] }, usd: 0, ...more }) as unknown as R;

(async () => {
  const letter = "Here is the message.\n\nDear Board,\nMy gate fob was turned off. Please turn it back on.\n\nThank you,";
  assert.ok(holdsLetter(letter));
  assert.ok(!holdsLetter("Write to the board and ask for the rule. Thank you."));
  assert.ok(needsStep(reply("Ask the board in writing for the rule.")));
  assert.ok(!needsStep(reply(letter)));
  assert.ok(!needsStep(reply("Which state is the home in?")));
  // 读过法条之后的问句不算缺了就写不了。
  assert.ok(needsStep(reply("Florida law bars this. Do you want it in writing?", { steps: ["read_law:"] })));
  assert.ok(!needsStep(reply("It is ready.", { steps: ["draft_letter:records"], drafts: [{ id: "records", body: "x", missing: [] }] as never })));
  const said: string[] = [];
  const got = await selfstep(reply("Ask for the rule.", { offers: [{ id: "a" }] as never, usd: 1 }), async (_s, line) => { said.push(line); return reply(letter, { offers: [{ id: "a" }, { id: "b" }] as never, usd: 2, steps: ["bare:6"] }); });
  assert.deepEqual(said, [SELF_LINE]);
  assert.equal(SELF_LINE, "Write out the message I should send.");
  assert.ok(got.text.startsWith("Ask for the rule.\n\nHere is the message."));
  assert.deepEqual([got.offers?.map((o) => o.id), got.steps, got.usd], [["a", "b"], ["selfstep", "bare:6"], 3]);
  console.log("ok: selfstep");
  process.exit(0);
})();
