import assert from "node:assert/strict";
import { autodraft } from "./autodraft";
import type { BrainState } from "./brain";

const fill = (args: object) => (async () => ({ usd: 0, message: { role: "assistant", content: null, tool_calls: [{ id: "1", type: "function", function: { name: "fill_form", arguments: JSON.stringify(args) } }] } })) as never;
const reply = (ids: string[], text: string) => {
  const state = { messages: [{ role: "user", content: text }], drafts: [] } as unknown as BrainState;
  return { offers: ids.map((id) => ({ id })), drafts: state.drafts, state, steps: ['card:[{"matter":"parking_or_towing","state":"FL"}]'], usd: 0 };
};

(async () => {
  // 拍照记录没有信：跳过它，起门禁那一封；小表里认出是大门，法条和“今天让我进门”才出得来。
  const got = reply(["photo-log", "access-cutoff"], "Our gate fobs were shut off because the account is delinquent.");
  await autodraft(got, "web", { call: fill({ access_or_entry: "door" }) });
  assert.deepEqual(got.drafts.map((d) => d.id), ["access-cutoff"]);
  assert.match(got.drafts[0].body ?? "", /get in today/);
  assert.match(got.drafts[0].body ?? "", /720\.305/);
  assert.equal(got.state.drafts, got.drafts);
  assert.ok(got.steps.includes("draft_letter:access-cutoff"));
  // 回话时已经写了的不重写。
  await autodraft(got, "web", { call: fill({}) });
  assert.equal(got.drafts.length, 1);
  // 车是空的：什么都不加。
  const none = reply([], "hello");
  await autodraft(none, "web", { call: fill({}) });
  assert.deepEqual([none.drafts.length, none.steps.at(-1)], [0, "autodraft:none"]);
  console.log("ok: autodraft");
  process.exit(0);
})();
