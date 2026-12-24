import assert from "node:assert/strict";
import { linkwheel } from "./linkwheel";

(async () => {
  const fill = (together: string) => (async () => ({ cards: [{ together }] as never, now: [], usd: 0.001, ms: 1 })) as never;
  const reply = () => ({ offers: [{ id: "records", title: "t", what: "w" }], drafts: [], steps: ["draft_letter:records"], state: { messages: [], drafts: [] } as never });
  const many = await linkwheel(reply(), ["all of us"], fill("many_owners"));
  assert.deepEqual([many.reply.offers?.map((o) => o.id), many.reply.steps.at(-1)], [["records", "ask-owners"], "linkwheel:ask-owners"]);
  // 放过一次不再放。
  const again = await linkwheel({ ...reply(), state: many.reply.state }, ["all of us"], fill("many_owners"));
  assert.equal(again.reply.offers?.length, 1);
  for (const t of ["alone", "few_neighbors"]) {
    const got = await linkwheel(reply(), ["me"], fill(t));
    assert.deepEqual([got.reply.offers?.length, got.reply.steps.at(-1)], [1, `linkwheel:none:${t}`]);
  }
  const none = await linkwheel(reply(), ["x"], (async () => ({ cards: null, now: [], usd: 0, ms: 1 })) as never);
  assert.equal(none.reply.steps.at(-1), "linkwheel:none:empty");
  console.log("ok: linkwheel");
  process.exit(0);
})();
