import assert from "node:assert/strict";
import { talk } from "../brain";
import { caseTurn, doWork, FIND_POINT, FLOW_NEXT, NEXT_WORK, WORTH } from "../case-file";
import { FIND_LEVER, leversOn, type FindLevers } from "./connect";

const slots = (x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "a", type: "function", function: { name: "put_in_file", arguments: JSON.stringify(x) } }] }, usd: 0 });
const ask = (name: string, x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "b", type: "function", function: { name, arguments: JSON.stringify(x) } }] }, usd: 0 });
type Asked = { messages: { content: string | null }[]; tools: { function: { name: string } }[] };
const model = (answers: object[]) => { const asked: Asked[] = []; return { asked, call: (async (a: Asked) => { asked.push(structuredClone(a)); return answers[asked.length - 1] ?? null; }) as never }; };
const tools = ["read_law", "search_web"].map((name) => ({ function: { name } }));
const names = (a: Asked) => a.tools.map((t) => t.function.name);
const letter = "Subject: Records\n\nDear Board,\n\nUnder A.R.S. § 33-1805 I ask for the records. Please reply in writing.\n\nSincerely,\n[Your name]";
const came = "My Arizona HOA will not show me the records.";
const lever = (read: boolean): FindLevers => async () => ({ usd: 0.001, levers: [{ id: "records-clock", score: 0.6, law: { state: "Arizona", cite: "A.R.S. § 33-1805", url: "https://www.azleg.gov/ars/33/01805.htm", read } }] }) as never;

(async () => {
  // 开关三样都要，缺一样就是普通访客。
  for (const [levers, find, after] of [[true, true, false], ["shelf", false, false], ["levers-after", true, true], ["shelf-after", false, true]] as const) assert.deepEqual(leversOn(true, { test: true, levers }), { find, after });
  for (const [team, body] of [[false, { test: true, levers: true }], [true, { levers: true }], [true, { test: true }], [true, { test: true, levers: "true" }], [false, { test: true, levers: "shelf" }]] as const) assert.ok(!leversOn(team, body));

  // 没开：工具、给模型的话一个字不差。
  const off = model([slots({ point: "P", facts: [], letter })]);
  await doWork(undefined, came, { tools, use: async () => ({}), known: [], call: off.call, about: "earlier" });
  assert.deepEqual(names(off.asked[0]), ["read_law", "search_web", "put_in_file"]);
  assert.ok(!JSON.stringify(off.asked[0]).includes("find_lever"));

  // 开了：找招摆在 read_law 旁边，线索进“我们已有的”那段；读过原文的本州条号照写、记账。
  const steps: string[] = [], known: string[] = [], wants: unknown[] = [];
  const find: FindLevers = async (want, o) => { wants.push([want, o.state]); return lever(true)(want, o); };
  const on = model([ask("find_lever", { want: "make them hand over records" }), slots({ point: "P", facts: [], letter })]);
  const got = await doWork(undefined, came, { tools, use: async () => ({}), known, call: on.call, about: "earlier", levers: { find, clues: ["Guess, from the request: in Nevada."] }, steps });
  assert.deepEqual(names(on.asked[0]), ["read_law", FIND_LEVER.function.name, "search_web", "put_in_file"]);
  // 有招可找，才说哪样最有价值；没有就不提。
  assert.ok(on.asked[0].messages[0].content!.startsWith(WORTH) && !off.asked[0].messages[0].content!.includes(WORTH));
  assert.ok(on.asked[0].messages[0].content!.includes('earlier\nGuess, from the request: in Nevada.'));
  // 认州只认他说的，不认线索。
  assert.deepEqual(wants, [["make them hand over records", "arizona"]]);
  assert.equal(on.asked.length, 2);
  assert.ok(on.asked[1].messages.at(-1)!.content!.includes("records-clock"));
  assert.ok(known[0].startsWith("https://") && known[0].includes("33-1805"));
  assert.equal(got.usd, 0.001);
  assert.deepEqual(steps, ["lever:tools:read_law+find_lever+search_web+put_in_file", "lever:ask:make them hand over records", "lever:got:records-clock@0.6", "lever:used:records-clock"]);

  // 信写完再递一整个功能的做法：关键点和收件人锁住；改了用改的，说 KEEP 或没答上来就用原来那封；找不着对题的什么都不递。
  const harder = letter.replace("Please reply in writing.", "Please reply in writing within 10 days.");
  for (const [second, want, mark] of [[slots({ point: "OTHER", facts: [], letter: harder }), harder, "flow:changed"], [{ message: { role: "assistant", content: "KEEP" }, usd: 0 }, letter, "flow:kept"], [null, letter, "flow:kept"]] as const) {
    const late = model([slots({ point: "P", facts: [], letter }), ...(second ? [second] : [])]);
    const log: string[] = [], read: unknown[] = [];
    const out = await doWork(undefined, came, { tools, use: async (n, a) => { read.push([n, a]); return a.ids && (a.ids as string[])[0] === "wrong-state" ? [{ id: "wrong-state", error: "only in Ohio" }] : [{ id: "records", how: "steps" }]; }, known: [], call: late.call, steps: log, levers: { flow: async () => [{ id: "wrong-state", score: 0.9 }, { id: "records", score: 0.8 }], clues: [] } });
    assert.ok(late.asked[1].messages.at(-1)!.content!.includes(FLOW_NEXT.slice(0, 40)));
    assert.deepEqual(read.at(-1), ["read_feature", { ids: ["records"], state: "Arizona" }]);
    assert.deepEqual([out.work?.letter, out.work?.point, out.work?.flow, log], [want, "P", "records", ["lever:tools:read_law+search_web+put_in_file", "flow:records@0.8", mark]]);
  }
  const none = model([slots({ point: "P", facts: [], letter })]);
  await doWork(undefined, came, { tools, use: async () => ({}), known: [], call: none.call, levers: { flow: async () => [], clues: [] } });
  assert.equal(none.asked.length, 1);
  assert.deepEqual(leversOn(true, { test: true, levers: "flow" }), { find: false, after: false, flow: true });

  // 没读过原文的条号、不知道他在哪州：信里用了就退回一次，第二次照收（出口把关还在后面）。
  for (const [find, post] of [[lever(false), came], [lever(true), "My HOA will not show me the records."]] as const) {
    const bad = model([ask("find_lever", { want: "records" }), slots({ point: "P", facts: [], letter }), slots({ point: "P", facts: [], letter })]);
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
    const m = model([ask("find_lever", { want: "records" }), slot, ...(read ? [] : [slot]), { message: { role: "assistant", content: "Here is why." }, usd: 0 }]);
    const turn = await caseTurn(talk, undefined, came, came, { channel: "web", pick: async () => [], fill: async () => ({}), letterTool: true, levers: { find, clues: [] } } as never, m.call);
    assert.equal(turn.reply!.text.includes(made), read, turn.reply!.text);
    assert.ok(turn.reply!.steps.includes("lever:used:l"), turn.reply!.steps.join());
  }
  // 考试两边：模型真正收到的工具名单，除了找招和那四样，一样不差。
  const received = async (levers?: object) => {
    const m = model([slots({ point: "P", facts: [], letter }), { message: { role: "assistant", content: "Here is why." }, usd: 0 }]);
    const turn = await caseTurn(talk, undefined, came, came, { channel: "web", pick: async () => [], fill: async () => ({}), letterTool: true, mayBuild: false, ...(levers ? { levers } : {}) } as never, m.call);
    const got = names(m.asked[0]), noted = turn.reply!.steps.find((x) => x.startsWith("lever:tools:"));
    assert.equal(noted, levers ? `lever:tools:${got.join("+")}` : undefined);
    return got;
  };
  const plain = await received(), pharmacy = await received({ find: lever(true), clues: [] }), shelf = await received({ clues: [] });
  const four = ["search_project", "open_file", "read_feature", "recall_moves"];
  assert.ok(!plain.includes("find_lever") && four.every((n) => !plain.includes(n)), plain.join());
  assert.deepEqual(pharmacy.filter((n) => n !== "find_lever"), plain);
  assert.ok(pharmacy.includes("find_lever") && four.every((n) => !pharmacy.includes(n)), pharmacy.join());
  assert.ok(!shelf.includes("find_lever") && four.every((n) => shelf.includes(n)), shelf.join());
  assert.deepEqual(shelf.filter((n) => !four.includes(n)), plain);
  // 先想后给：第一步只有两格、没有别的工具；第二步工具和书架一样，关键点摆最前、改不了。后面的回合照旧。
  const think = { message: { role: "assistant", content: null, tool_calls: [{ id: "p", type: "function", function: { name: "put_in_file", arguments: JSON.stringify({ who: "Owner", point: "Is it in writing?" }) } }] }, usd: 0.01 };
  const log: string[] = [];
  const two = model([think, slots({ point: "Something else", facts: [], letter })]);
  const done = await doWork(undefined, came, { tools, use: async () => ({}), known: [], call: two.call, levers: { clues: ["Guess: in Nevada."], after: true }, steps: log });
  assert.deepEqual(names(two.asked[0]), ["put_in_file"]);
  assert.deepEqual(Object.keys((two.asked[0].tools[0] as never as { function: { parameters: { properties: object } } }).function.parameters.properties), ["who", "point"]);
  const [one, then] = [two.asked[0].messages[0].content!, two.asked[1].messages[0].content!];
  assert.ok(one.includes("Guess: in Nevada.") && one.includes(came) && one.endsWith(FIND_POINT) && !one.includes(NEXT_WORK));
  assert.equal(then, `The turning point: Is it in writing?\n\n${one}\n\n${NEXT_WORK}`);
  assert.deepEqual(names(two.asked[1]), ["read_law", "search_web", "put_in_file"]);
  assert.deepEqual([done.work?.point, done.work?.who, done.usd], ["Is it in writing?", "Owner", 0.01]);
  assert.deepEqual(log, ["lever:tools-1:put_in_file", "lever:point:Is it in writing?", "lever:tools:read_law+search_web+put_in_file"]);
  const later = model([slots({ point: "New point", facts: [], letter })]);
  const next = await doWork({ point: "Is it in writing?", entries: [] }, came, { tools, use: async () => ({}), known: [], call: later.call, levers: { clues: [], after: true } });
  assert.deepEqual([later.asked.length, next.work?.point], [1, "New point"]);
  console.log("ok: levers connect");
})();
