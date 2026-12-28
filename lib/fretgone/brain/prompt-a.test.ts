import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { doWork, FIND_POINT, proofread, SAY_WHY, sayWhy, tell } from "./case-file";
import { CORE, workSystem } from "./own-words";

type Asked = { system: string; messages: { role: string; content: string }[]; tools: { function: { name: string; parameters: { properties: { facts: { maxItems: number; items: { maxLength: number }; description: string } } } } }[] };
const file = (facts: string[]) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: Math.random().toString(36).slice(2), type: "function", function: { name: "put_in_file", arguments: JSON.stringify({ who: "an owner", point: "p", facts, letter: "NONE: not yet" }) } }] }, usd: 0 });
// 先想关键点那一问：这里当没想成，照旧和下一步一起问；新的先后顺序在 case-file.test.ts 里单独考。
const pointStep = (a: { messages: { content?: string | null }[] }) => Boolean(a.messages.at(-1)?.content?.endsWith(FIND_POINT));
const model = (answers: object[]) => { const asked: Asked[] = []; return { asked, call: (async (a: Asked) => { if (pointStep(a)) return null; asked.push(structuredClone(a)); return answers[asked.length - 1] ?? null; }) as never }; };
const DAY = /^Today: \d{4}-\d\d-\d\d\.\n\n/;
const named = (...n: string[]) => n.map((name) => ({ function: { name } }));

(async () => {
  // 开头那一句只列工具单里真有的；一样都没有就只有第一句。
  assert.equal(workSystem(["read_law", "read_sample_documents", "state_office", "search_web", "open_page"]), CORE.replace("Good work", "You are rigorous and take the initiative. You can look through state laws, other communities' governing documents, the state offices that take complaints and the web. Good work"));
  assert.equal(workSystem(["write_letter"]), CORE.replace("Good work", "You are rigorous and take the initiative. Good work"));

  const one = model([file(["x".repeat(401)]), file(Array.from({ length: 10 }, (_, i) => `${i} ${"y".repeat(500)}`))]);
  const got = await doWork(undefined, "The gate is broken.", { tools: named("read_law"), use: async () => ({}), known: [], call: one.call, now: () => Date.parse("2026-12-28T03:00:00Z") });
  assert.equal(one.asked[0].system, workSystem(["read_law"]));
  assert.match(one.asked[0].messages[0].content, /^Today: 2026-12-27\.\n\n/);
  const facts = one.asked[0].tools.at(-1)!.function.parameters.properties.facts;
  assert.deepEqual([facts.maxItems, facts.items.maxLength], [8, 400]);
  assert.equal(facts.description, "What was found, one fact each, first what answers what they asked. For law: the section and its conditions.");
  assert.ok(one.asked[1].messages.at(-1)!.content.includes("at most 8, each under 400 characters"));
  assert.deepEqual([got.work!.facts.length, got.work!.facts[0].length], [8, 400]);

  // 说话那一步：有日期，系统文字照旧。
  const two = model([{ message: { role: "assistant", content: "ok" }, usd: 0 }]);
  await tell(got.work!, "", "The gate is broken.", true, "", "en", two.call);
  assert.match(two.asked[0].messages[0].content, DAY);
  assert.equal(two.asked[0].system, CORE);
  assert.ok(two.asked[0].messages[0].content.includes("If someone is in danger, say what to do about that first, in one sentence."));
  assert.ok(two.asked[0].messages[0].content.includes(SAY_WHY.replace("what this letter is for", "what this work is for")));
  assert.equal(SAY_WHY, "In a few sentences, tell them what to do now and, in one sentence, what this letter is for.");
  assert.ok(sayWhy("门坏了").startsWith("In a few sentences, in Chinese, tell them what to do now"));
  // 校信：信里有他没说过的就改掉；谁都没说过的数字换不进去，信里没有的句子不动。
  const mine = "Dear Board,\n\n1. The gate is broken.\n2. The lawyers were asked a general question.\n3. Please fix it by Friday.\n\nSincerely,\n[Your name]";
  const fix = (changes: object[]) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "f", type: "function", function: { name: "correct_letter", arguments: JSON.stringify({ changes }) } }] }, usd: 0 });
  const three = model([fix([{ sentence: "The lawyers were asked a general question.", instead: "" }, { sentence: "Please fix it by Friday.", instead: "Please fix it within 45 days." }, { sentence: "Not in the letter at all.", instead: "x" }])]);
  assert.equal((await proofread(mine, ["f"], "The gate is broken.", three.call)).letter, "Dear Board,\n\n1. The gate is broken.\n2. Please fix it by Friday.\n\nSincerely,\n[Your name]");
  assert.equal((await proofread(mine, ["f"], "x", model([{ message: { role: "assistant", content: "NOTHING" }, usd: 0 }]).call)).letter, mine);
  assert.equal((await proofread(mine, ["f"], "x", model([]).call)).letter, mine);
  console.log("ok: prompt-a");
})();
