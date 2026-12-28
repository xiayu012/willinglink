// 替身答主 AI：一回合一个进程，下一问只递新来的几条；接不上就从头给。
import assert from "node:assert/strict";
import { test } from "node:test";
import { byTalk, endTalk, nextPage, type Asked } from "./stand-in/model";

const tools = [{ function: { name: "write_letter" } }];
const first: Asked["messages"] = [{ role: "system", content: "GOAL" }, { role: "user", content: "My fence." }];
const call = { role: "assistant", content: null, tool_calls: [{ id: "c1", function: { name: "read_law", arguments: "{}" } }] };

test("接着说：只递新来的几条，带上刚才那几次工具的编号", async () => {
  const said: string[] = [];
  let began = 0;
  const begin = () => { began++; return { say: async (page: string) => { said.push(page); return '{"content":"ok"}'; }, close: () => {} }; };
  const ask = (messages: Asked["messages"]) => byTalk({ model: "m", messages, tools }, "sonnet", begin, "");
  await ask(first);
  await ask([...first, call, { role: "tool", tool_call_id: "c1", content: "THE LAW" }]);
  assert.deepEqual([began, said.length], [1, 2]);
  assert.ok(said[0].includes("My fence.") && said[1].includes("THE LAW") && said[1].includes("c1") && !said[1].includes("My fence."));
  // 前面改过一个字：换一个进程，从头给。
  await ask([{ role: "system", content: "OTHER" }, ...first.slice(1), call, { role: "tool", tool_call_id: "c1", content: "THE LAW" }]);
  assert.ok(began === 2 && said[2].includes("My fence."));
  endTalk();
  assert.equal(nextPage(first, { model: "m", messages: first }), undefined);
});
