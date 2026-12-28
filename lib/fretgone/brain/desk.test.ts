import assert from "node:assert/strict";
import test from "node:test";
import { lawDesk } from "./desk";

const RULE = "§ 12.4 The board’s decision — made at a meeting — may not take effect until 10 days after notice, and a fee of $1.50 applies. An owner shall receive a copy.";
const passages = Object.assign([{ url: "", text: RULE }, { url: "", text: "§ 12.5 A member may inspect records on written request." }], {}) as Parameters<typeof lawDesk>[1];
const tool = (args: unknown) => ({ usd: 0, message: { role: "assistant", content: null, tool_calls: [{ id: "c", type: "function", function: { name: "hand_back", arguments: typeof args === "string" ? args : JSON.stringify(args) } }] } });
/** 按次序答话的假模型。 */
const model = (answers: unknown[]) => { let n = 0; const call = (async () => { const a = answers[Math.min(n++, answers.length - 1)]; if (a instanceof Error) throw a; return a; }) as never; return { call, asked: () => n }; };
const quoting = (quote: string) => tool({ findings: [{ answer: "Yes.", section: "§ 12.4", quote }], missing: "" });
const read = async (m: ReturnType<typeof model>, p = passages) => (await lawDesk(m.call, p, "Ohio", "q", "w"));

test("抄的原话只差空格、引号、横线、章节号、省略号：算数", async () => {
  for (const q of ["The board's decision - made at a meeting - may not take effect", "§12.4 The board’s  decision—made at a meeting—may not", "The board’s decision … may not take effect until 10 days after notice", "The board's decision [...] An owner shall receive a copy."]) {
    const m = model([quoting(q)]), r = await read(m);
    assert.equal((r.out.findings as unknown[]).length, 1, q);
    assert.equal(m.asked(), 1, q);
  }
});
test("换了字、改了数、跨两段拼的、前后颠倒的：不算，退回去一次", async () => {
  for (const q of ["The board’s decision may take effect until 10 days after notice", "and a fee of $150 applies. An owner shall receive", "An owner shall receive a copy. § 12.5 A member may inspect", "An owner shall receive a copy … The board’s decision"]) {
    const m = model([quoting(q)]), r = await read(m);
    assert.deepEqual([r.out.findings, m.asked()], [[], 2], q);
  }
});
test("只定得了一半：那一半和缺的那一半都交回去", async () => {
  const r = await read(model([tool({ findings: [{ answer: "Ten days.", section: "§ 12.4", quote: "until 10 days after notice" }], missing: "", not_covered: "Whether it is a crime." })]));
  assert.equal((r.out.findings as unknown[]).length, 1);
  assert.deepEqual([r.out.not_covered, r.out.note], ["Whether it is a crime.", undefined]);
});
test("没用 hand_back 交、交的读不出来：再问一次；还不成就说没查成，不说库里没有", async () => {
  const plain = { usd: 0, message: { role: "assistant", content: "Ten days." } };
  for (const bad of [plain, tool("{oops")]) assert.equal(((await read(model([bad, quoting("until 10 days after notice")]))).out.findings as unknown[]).length, 1);
  for (const lost of [plain, new Error("timeout")]) {
    const r = await read(model([lost]));
    assert.match(String(r.out.note), /look-up failed/);
    assert.equal(r.step.split(":")[2], "failed");
  }
  assert.equal((await read(model([tool({ findings: [], missing: "" })]))).out.note, "Not settled by our library.");
});
test("点了名、库里没有的条号，说出来", async () => {
  const r = await read(model([tool({ findings: [], missing: "" })]), Object.assign([...passages], { notHeld: ["99.011"] }));
  assert.match(String(r.out.note), /^Not settled by our library\. Our library does not hold 99\.011/);
});
