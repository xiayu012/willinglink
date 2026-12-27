import assert from "node:assert/strict";
import { talk } from "../brain";
import { caseTurn, doWork } from "../case-file";
import { leversOn, type FindLevers } from "./connect";

const slots = (x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "a", type: "function", function: { name: "put_in_file", arguments: JSON.stringify({ reply: "Here is why.", ...x }) } }] }, usd: 0 });
const ask = (name: string, x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "b", type: "function", function: { name, arguments: JSON.stringify(x) } }] }, usd: 0 });
type Asked = { messages: { content: string | null }[]; tools: { function: { name: string } }[] };
/** “还没查过”退回的那一下：原样再交一次，不算进问过的次数（另有专门的考题）。 */
const bounced = (a: { messages: { content?: unknown }[] }) => String(a.messages.at(-1)?.content ?? "").includes("Nothing has been looked up");
const model = (answers: object[]) => { const asked: Asked[] = []; return { asked, call: (async (a: Asked) => { if (bounced(a)) return answers[asked.length - 1] ?? null; asked.push(structuredClone(a)); return answers[asked.length - 1] ?? null; }) as never }; };
const tools = ["read_law", "search_web"].map((name) => ({ function: { name } }));
const names = (a: Asked) => a.tools.map((t) => t.function.name);
const letter = "Subject: Records\n\nDear Board,\n\nUnder A.R.S. § 33-1805 I ask for the records. Please reply in writing.\n\nSincerely,\n[Your name]";
const came = "My Arizona HOA will not show me the records.";
const lever = (read: boolean): FindLevers => async () => ({ usd: 0.001, levers: [{ id: "records-clock", score: 0.6, law: { state: "Arizona", cite: "A.R.S. § 33-1805", url: "https://www.azleg.gov/ars/33/01805.htm", read } }] }) as never;

(async () => {
  // 开关三样都要，缺一样就是普通访客。
  for (const [levers, find] of [[true, true], ["shelf", false]] as const) assert.deepEqual(leversOn(true, { test: true, levers }), { find });
  for (const [team, body] of [[false, { test: true, levers: true }], [true, { levers: true }], [true, { test: true }], [true, { test: true, levers: "true" }], [false, { test: true, levers: "shelf" }]] as const) assert.ok(!leversOn(team, body));

  // 没开：工具、给模型的话一个字不差。
  const off = model([slots({ point: "P", facts: [], letter })]);
  await doWork(undefined, came, { tools, use: async () => ({}), known: [], call: off.call, about: "earlier" });
  assert.deepEqual(names(off.asked[0]), ["look_up", "put_in_file"]);
  assert.ok(!JSON.stringify(off.asked[0]).includes("find_lever"));

  // 开了：找招并在 look_up 里，线索进“我们已有的”那段；读过原文的本州条号照写、记账。
  const steps: string[] = [], known: string[] = [], wants: unknown[] = [];
  const find: FindLevers = async (want, o) => { wants.push([want, o.state]); return lever(true)(want, o); };
  const on = model([ask("look_up", { question: "make them hand over records" }), slots({ point: "P", facts: [], letter })]);
  const got = await doWork(undefined, came, { tools, use: async () => ({}), known, call: on.call, about: "earlier", levers: { find, clues: ["Guess, from the request: in Nevada."] }, steps });
  assert.deepEqual(names(on.asked[0]), ["look_up", "put_in_file"]);
  assert.ok(on.asked[0].messages[0].content!.includes('earlier\nGuess, from the request: in Nevada.'));
  // 认州只认他说的，不认线索。
  assert.deepEqual(wants, [["make them hand over records", "arizona"]]);
  assert.equal(on.asked.length, 2);
  assert.ok(on.asked[1].messages.at(-1)!.content!.includes("## Ways that worked out before"));
  assert.ok(known[0].startsWith("https://") && known[0].includes("33-1805"));
  assert.equal(got.usd, 0.001);
  assert.deepEqual(steps, ["lever:tools:look_up+put_in_file", "look_up:make them hand over records", "lever:ask:make them hand over records", "lever:got:records-clock@0.6", "lever:used:records-clock"]);

  // 没读过原文的条号、不知道他在哪州：信里用了就退回一次，第二次照收（出口把关还在后面）。
  for (const [find, post] of [[lever(false), came], [lever(true), "My HOA will not show me the records."]] as const) {
    const bad = model([ask("look_up", { question: "records" }), slots({ point: "P", facts: [], letter }), slots({ point: "P", facts: [], letter })]);
    const out = await doWork(undefined, post, { tools, use: async () => ({}), known: [], call: bad.call, levers: { find, clues: [] } });
    assert.equal(bad.asked.length, 3);
    assert.ok(bad.asked[2].messages.at(-1)!.content!.includes("A.R.S. § 33-1805, which we have not read for their state"));
    assert.ok(out.work);
  }
  // 走完整个回合，过出口把关（letter-law.ts）：招带来的读过原文的条号留在信里，没读过的整句拿掉。
  const made = "Under A.R.S. § 33-1877 I ask for the records.";
  const cites = letter.replace("Under A.R.S. § 33-1805 I ask for the records.", made);
  for (const read of [true, false]) {
    const find: FindLevers = async () => ({ usd: 0, levers: [{ id: "l", law: { state: "Arizona", cite: "A.R.S. § 33-1877", url: "https://www.azleg.gov/x", read } }] }) as never;
    const slot = slots({ point: "P", facts: [], letter: cites });
    const m = model([ask("look_up", { question: "records" }), slot, ...(read ? [] : [slot])]);
    const turn = await caseTurn(talk, undefined, came, came, { channel: "web", pick: async () => [], fill: async () => ({}), letterTool: true, levers: { find, clues: [] } } as never, m.call);
    assert.equal(turn.reply!.text.includes(made), read, turn.reply!.text);
    assert.ok(turn.reply!.steps.includes("lever:used:l"), turn.reply!.steps.join());
  }
  console.log("ok: levers connect");
})();
