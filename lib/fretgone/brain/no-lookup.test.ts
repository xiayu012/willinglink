import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { askedAbout, doWork } from "./case-file";

const call = (name: string, args: object) => ({ message: { role: "assistant", content: "", tool_calls: [{ id: Math.random().toString(36).slice(2), type: "function", function: { name, arguments: JSON.stringify(args) } }] }, usd: 0 });
const filed = call("put_in_file", { who: "an owner", point: "p", facts: ["f"], letter: "NONE: not yet" });
const law = [{ function: { name: "read_law" } }];
const run = async (came: string, answers: object[], file?: { point: string; entries: string[] }) => {
  const steps: string[] = [], sent: string[] = [];
  let n = 0;
  const got = await doWork(file, came, { tools: law, use: async () => ({ reading: "nothing" }), known: [], steps, call: (async (a: { messages: { role: string; content: string }[] }) => { const last = a.messages.at(-1)!; if (last.role === "tool") sent.push(last.content); return answers[n++] ?? null; }) as never });
  assert.ok(got.work);
  return { n, steps, sent: sent.join("\n") };
};

(async () => {
  // 问了、没查：退一次，第二次照收。
  const back = await run("I live in Texas. What are the legal grounds we have", [filed, filed]);
  assert.equal(back.n, 2);
  assert.match(back.sent, /They asked: What are the legal grounds we have\. You have not looked up the law/);
  assert.ok(!back.sent.includes("state is not known"));
  assert.ok(back.steps.includes("work:no-lookup"));
  // 没说州的多一句。
  assert.match((await run("Can they fine me?", [filed, filed])).sent, /Their state is not known: .*ask them for theirs\./);
  // 查过了、没问话、后来回合问的是别的：直接收。
  assert.equal((await run("Can they fine me?", [call("read_law", { question: "fines" }), filed])).n, 2);
  assert.deepEqual((await run("Can they fine me?", [call("read_law", { question: "fines" }), filed])).steps, []);
  assert.equal((await run("The gate is broken.", [filed])).n, 1);
  assert.equal((await run("what is my dog called", [filed], { point: "p", entries: [] })).n, 1);
  assert.equal(askedAbout("他们能罚我吗", true), "他们能罚我吗");
  assert.equal(askedAbout("The answer that came back to the letter:\nCan you prove it?", true), "");
  console.log("ok: no-lookup");
})();
