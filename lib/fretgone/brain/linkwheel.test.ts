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
  // 反对摊派、罢免董事递签名链接，不递“问每一户”。
  const assess = (async () => ({ cards: [{ together: "many_owners", matter: "special_assessment_or_reserves" }] as never, now: [], usd: 0, ms: 1 })) as never;
  const levy = await linkwheel({ ...reply(), offers: [{ id: "ask-owners", title: "t", what: "w" }] }, ["we all oppose the $2,400 special assessment"], assess);
  assert.deepEqual([levy.reply.offers?.map((o) => o.id), levy.reply.steps.at(-1)], [["petition"], "linkwheel:petition"]);
  const recall = await linkwheel(reply(), ["I want to recall the board president"], fill("alone"));
  assert.deepEqual(recall.reply.offers?.map((o) => o.id), ["records", "petition"]);
  const fewLevy = (async () => ({ cards: [{ together: "few_neighbors", matter: "special_assessment_or_reserves" }] as never, now: [], usd: 0, ms: 1 })) as never;
  const few = await linkwheel(reply(), ["Several neighbors and I want to push back together"], fewLevy);
  assert.deepEqual(few.reply.offers?.map((o) => o.id), ["records", "petition"]);
  console.log("ok: linkwheel");
  process.exit(0);
})();
// 2026-12-24 线上罢免第一轮的原话：没认成罢免，签名链接没递。
import { needsRecall } from "./first-step";
assert.ok(needsRecall("A lot of us want the whole board out. They hired a relative for landscaping. How do we remove them?"));
assert.ok(!needsRecall("I want the board to find out who parked there."));
