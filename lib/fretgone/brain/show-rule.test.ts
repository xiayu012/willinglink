import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { talk } from "./brain";
import { needsTheRule } from "./show-rule";
import { has, seen } from "./signs-fake";

assert.equal(needsTheRule(has("fined", "noticed", "charged"), "x")?.add, "fine-dispute");
assert.equal(needsTheRule(has("noticed", "charged"), "x")?.add, "violation-response");
assert.equal(needsTheRule(has("charged"), "x")?.add, "account-dispute");
assert.equal(needsTheRule(has("fined"), "I'm a tenant and the HOA fined me."), null);
assert.equal(needsTheRule(has(), "My HOA fined me."), null);

for (const id of ["fine-dispute", "account-dispute", "violation-response", "records"]) assert.ok(ALL_FEATURES.some((f) => f.id === id), id);

async function run() {
  const turn = async (said: string, picked: string[]) =>
    (await talk(undefined, said, { signs: seen("fined"), call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: picked, ok: true, usd: 0, top: "" }) }))!;
  const t = await turn("Our Texas HOA fined us $300 over our trash cans.", ["change-request"]);
  assert.deepEqual(t.offers?.map((o) => o.id).slice(0, 2), ["fine-dispute", "change-request"]);
  assert.ok(t.steps.includes("fork:show-me-the-rule"));
  assert.ok(!(await turn("Our HOA fined us $300.", ["records"])).steps.some((s) => s.startsWith("fork:"))); // 车里已经有回这一下的
  // 没说州：罚款那一封用不了，放违规通知那一封。
  assert.equal((await turn("Our HOA fined us $300.", [])).offers?.[0]?.id, "violation-response");
  const title = ALL_FEATURES.find((f) => f.id === "fine-dispute")!.title;
  const pressed = (await talk(t.state, `Yes, please: ${title}`, { signs: seen("fined"), call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: [], ok: true, usd: 0, top: "" }) }))!;
  assert.ok(pressed.steps.includes("forkstart:show-me-the-rule"));
  console.log("show-rule ok");
}
run();
