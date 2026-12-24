import assert from "node:assert/strict";
import { FORM_SAYS, formTool, readForm, takeOver } from "./form";
import { talk } from "./brain";
import type { gateway } from "./gateway";

// 给模型的只有格子名、可选项和那一句话：任何格子带上说明，或多出系统提示，这里就不过。
const tool = formTool([{ id: "records", title: "Get HOA financial records" }]);
assert.equal(tool.function.description, FORM_SAYS);
assert.equal(JSON.stringify(tool.function.parameters).includes('"description"'), false);
assert.deepEqual(Object.keys((tool.function.parameters as any).properties.matters.items.properties), ["other", "wants", "done_when", "who_can_end_it", "they_need_first", "if_ignored", "first_step_today", "unknown_that_changes_path", "say_to_user"]);

const filled = { matters: [{ other: "board", wants: "see the ledger", done_when: "sent", who_can_end_it: "board", they_need_first: [{ what: "bill", from_whom: "manager", node: "N1: send an email or message" }], if_ignored: [{ who: "court", node: "missing" }, { who: "x", node: "made-up: thing" }], first_step_today: "records: Get HOA financial records", unknown_that_changes_path: ["Which state?", "Condo?", "Third?"], say_to_user: "Ask in writing." }] };
const matters = readForm(JSON.stringify(filled));
const out = takeOver(matters, (id) => id === "records");
assert.deepEqual(out.ids, ["records"]);
assert.deepEqual(out.missing.map((m) => m.where), ["if_ignored"]);
assert.deepEqual(out.ask, ["Which state?", "Condo?"]);
assert.deepEqual(readForm("not json"), []);

async function main() {
  const sent: Parameters<typeof gateway>[0][] = [];
  const args = JSON.stringify(filled);
  const call: typeof gateway = async (a) => {
    sent.push({ ...a, messages: [...a.messages], tools: [...a.tools] });
    return sent.length === 1
      ? { usd: 0.001, message: { role: "assistant", content: null, tool_calls: [{ id: "1", type: "function", function: { name: "form", arguments: args } }] } }
      : { usd: 0.002, message: { role: "assistant", content: "Ask for the ledger in writing." } };
  };
  const never = async () => { throw new Error("the old pick must not run"); };
  const reply = await talk(undefined, "My HOA billed me and will not show the ledger.", { form: true, call, pick: never as any, fill: never as any, engine: never as any });
  // 第一次：只有表、那一句和他的话。
  assert.equal(sent[0].system, "");
  assert.equal(sent[0].note, "");
  assert.equal(sent[0].toolChoice, "form");
  assert.equal(sent[0].messages.length, 1);
  assert.equal(sent[0].messages[0].content, "My HOA billed me and will not show the ledger.");
  // 第二次：照常办。会话里和工具里都没有填表工具，读功能、写信的工具都在，不能自己往车里加。
  assert.equal(sent.length, 2);
  assert.equal(sent[1].messages.some((m) => m.role === "tool" || m.tool_calls?.length), false);
  const names = (sent[1].tools as { function: { name: string } }[]).map((t) => t.function.name);
  assert.ok(names.includes("read_feature") && names.includes("draft_letter") && names.includes("read_law"));
  assert.equal(names.includes("offer_feature"), false);
  assert.equal(names.includes("form"), false);
  assert.deepEqual(reply?.offers?.map((o) => o.id), ["records"]);
  assert.equal(reply?.text, "Ask for the ledger in writing.");
  console.log("form ok");
}
main();
