// 每一步的记录（call-log.ts）：叫模型、叫工具、没成的、太长的、照片、联系方式、库坏了、关掉。不碰真的库和模型。
import assert from "node:assert/strict";
import { test } from "node:test";
import { talk } from "./brain";
import { callLog, noted, noteTool } from "./call-log";
import { chatTurn } from "./chat-road";
import { gateway } from "./gateway";
import { judge } from "./judge";

process.env.AI_GATEWAY_API_KEY = "test-key-value";
process.env.FRETGONE_BEYOND_LETTER = "0";
delete process.env.FRETGONE_CALL_LOG;
type Saved = { step: number; kind: string; name: string; why: string | null; fixed: string | null; input: string; output: string; ms: number; usd: number | null; error: string | null };
/** 假的库：记下每句 SQL 和值。 */
const fakeDb = (fail?: unknown) => {
  const ran: { text: string; values: unknown[] }[] = [];
  const sql = (async (text: TemplateStringsArray, ...values: unknown[]) => { ran.push({ text: text.join("?"), values }); if (fail) throw fail; return []; }) as never;
  const rows = () => JSON.parse(String(ran[0].values.at(-1))) as Saved[];
  return { sql, ran, rows, texts: () => JSON.parse(String(ran[0].values[0])) as { hash: string; body: string }[] };
};
const stream = (delta: object, cost = 0.01) => new Response(`data: ${JSON.stringify({ choices: [{ delta, finish_reason: "stop" }] })}\n\ndata: ${JSON.stringify({ choices: [], usage: { cost } })}\n\ndata: [DONE]\n\n`);
const calls = (name: string, args: object) => ({ tool_calls: [{ index: 0, id: "c1", function: { name, arguments: JSON.stringify(args) } }] });
/** 这一段里 fetch 换成假的。 */
async function withFetch<T>(answer: (body: { messages: { role: string; content: unknown }[] }) => Response | Promise<Response>, run: () => Promise<T>): Promise<T> {
  const real = globalThis.fetch;
  globalThis.fetch = (async (_: unknown, init: RequestInit) => answer(JSON.parse(String(init.body)))) as typeof fetch;
  try { return await run(); } finally { globalThis.fetch = real; }
}
const ask = (content: string, more: object = {}) => gateway({ system: "Rules.", note: "", messages: [{ role: "user", content, ...more }], tools: [], model: "m/x", why: "chat" });

test("叫一次模型：递进去的、出来的、多久、多少钱、第几回合", async () => {
  const db = fakeDb(), log = callLog({ sql: db.sql, test: true });
  await withFetch(() => stream({ content: "Ask for the minutes." }), () => log.run(() => ask("Can they fine me?")));
  log.mark("abcdefabcdef", 3);
  await log.save();
  const [r] = db.rows();
  assert.deepEqual([r.step, r.kind, r.name, r.why, r.input, r.output, r.usd, r.error], [1, "model", "m/x", "chat", "user: Can they fine me?", "Ask for the minutes.", 0.01, null]);
  assert.ok(r.ms >= 0);
  assert.deepEqual(db.ran[0].values.slice(1, 4), ["abcdefabcdef", 3, true]);
  // 说明书只存编号，原文一份。
  assert.deepEqual(db.texts(), [{ hash: r.fixed, body: "Rules." }]);
  // 同一次写里顺手删 30 天以前的，有上限。
  assert.match(db.ran[1].text, /delete from fretgone\.ai_call where id in[\s\S]*limit/);
  assert.ok(db.ran[1].values.includes(30));
  assert.ok(!JSON.stringify(db.ran).includes("test-key-value"));
});

test("办工具：同名套着的只记一次，里面叫的模型写明是哪个工具叫的；工具自己报的错也记", async () => {
  const db = fakeDb(), log = callLog({ sql: db.sql });
  await withFetch(() => stream({ content: "found" }), () => log.run(async () => {
    await noteTool("read_law", { state: "TX" }, () => noteTool("read_law", { state: "TX" }, async () => { await gateway({ system: "", note: "", messages: [{ role: "user", content: "q" }], tools: [] }); return { law: "5.006" }; }));
    await noteTool("open_page", { url: "https://a.b" }, async () => ({ error: "could not open that page" }));
    await assert.rejects(noteTool("save", {}, async () => { throw new Error("boom"); }), /boom/);
  }));
  await log.save();
  assert.deepEqual(db.rows().map((r) => [r.kind, r.kind === "tool" ? r.name : r.why, r.output, r.error]), [["tool", "read_law", '{"law":"5.006"}', null], ["model", "read_law", "found", null], ["tool", "open_page", '{"error":"could not open that page"}', "could not open that page"], ["tool", "save", "", "boom"]]);
});

test("没成的、超时的也记，带着错误；没写完的那半截留着", async () => {
  const db = fakeDb(), log = callLog({ sql: db.sql });
  const half = () => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ choices: [{ delta: { content: "Half an ans" } }] })}\n`)); setTimeout(() => c.error(new Error("timed out")), 5); } }));
  await log.run(async () => {
    assert.equal(await withFetch(() => new Response("no money", { status: 402 }), () => ask("a")), null);
    assert.equal(await withFetch(half, () => ask("b")), null);
    assert.equal((await judge("said", ["Is it so?"], { request: (async () => { throw new Error("down"); }) as typeof fetch, key: "k" })).p, null);
  });
  await log.save();
  const rows = db.rows();
  assert.match(String(rows[0].error), /402 no money/);
  assert.deepEqual([rows[1].output, rows[1].error], ["Half an ans", "timed out"]);
  assert.equal(rows[2].error, "down");
});

test("是非题：题目、答案、花费；调用方照样读得到回答", async () => {
  const db = fakeDb(), log = callLog({ sql: db.sql });
  const request = (async () => Response.json({ answers: [{ name: "s0", probability: 0.9 }], provider_metadata: { gateway: { cost: "0.0002" } } })) as typeof fetch;
  assert.deepEqual((await log.run(() => judge("He said so.", ["Did he?"], { request, key: "k", model: "j/x" }))).p, [0.9]);
  await log.save();
  const [r] = db.rows();
  assert.deepEqual([r.name, r.input, r.output, r.usd], ["j/x", "He said so.\n\n1. Did he?", "1. 0.9", 0.0002]);
});

test("太长的截断并写明；照片只记有一张、多大；联系方式抹掉，分行还在", async () => {
  const db = fakeDb(), log = callLog({ sql: db.sql }), photo = `data:image/jpeg;base64,${"QUJD".repeat(1024)}`;
  await log.run(async () => {
    await withFetch(() => stream({ content: "Write to bob@example.com.\nCall 415-555-0100." }), () => ask("I am ann@example.com\nin unit 12", { images: [photo] }));
    await noteTool("open_page", { url: photo }, async () => "word ".repeat(10_000));
    await noted((async () => Response.json({ choices: [{ message: { content: "copied" } }] })) as typeof fetch)("https://x/v1/chat/completions", { body: JSON.stringify({ model: "r/x", messages: [{ role: "user", content: [{ type: "text", text: "Copy" }, { type: "image_url", image_url: { url: photo } }, { type: "file", file: { data: "QUJD".repeat(1024), media_type: "application/pdf" } }] }] }) });
  });
  await log.save();
  const [a, b, c] = db.rows();
  assert.equal(a.input, "user: I am\nin\n[picture, image/jpeg, 3 KB]");
  assert.equal(a.output, "Write to .\nCall .");
  assert.ok(b.output.length < 20_100 && b.output.endsWith("[cut, 50000 characters in all]"));
  assert.equal(c.input, "user: Copy\n[picture, image/jpeg, 3 KB]\n[file, application/pdf, 3 KB]");
  assert.equal(c.output, "copied");
  assert.ok(!JSON.stringify(db.ran).includes("QUJDQUJD"));
});

test("库坏了、表没建：回话照旧，也不往日志里写他的话", async () => {
  const log = callLog({ sql: fakeDb(Object.assign(new Error("relation missing: his words"), { code: "42P01" })).sql }), real = console.warn, warned: unknown[] = [];
  console.warn = (...x) => { warned.push(...x); };
  try {
    const r = await withFetch(() => stream({ content: "Fine." }), () => log.run(() => ask("his words")));
    assert.equal(r?.message.content, "Fine.");
    await log.save();
  } finally { console.warn = real; }
  assert.deepEqual(warned, ["call log not saved", "42P01"]);
});

test("关掉：什么都不写，回话照旧", async () => {
  process.env.FRETGONE_CALL_LOG = "0";
  try {
    const db = fakeDb(), log = callLog({ sql: db.sql });
    assert.equal((await withFetch(() => stream({ content: "Fine." }), () => log.run(() => ask("q"))))?.message.content, "Fine.");
    await log.save();
    assert.equal(db.ran.length, 0);
  } finally { delete process.env.FRETGONE_CALL_LOG; }
});

test("聊天那条路走一回合：每步都在，工具只记一次，后一步只写新递进去的", async () => {
  const db = fakeDb(), log = callLog({ sql: db.sql });
  let asked = 0;
  const answers = [{ content: '{"wants":"help with a fine","ours":true,"say":""}' }, { content: "Whether they may fine." }, calls("state_office", { state: "Texas", about: "fines" }), { content: "The state office takes these." }, { content: "Plan." }, { content: "Nothing." }, { content: "Write to the state office." }];
  const said = "My Texas HOA fined me without a hearing.";
  const turned = await withFetch(() => stream(answers[asked++]), () => log.run(() => chatTurn(talk, undefined, said, said, {}, undefined, undefined, { look: async () => [] })));
  assert.match(turned.reply?.text ?? "", /Write to the state office/);
  await log.save();
  const rows = db.rows(), main = rows.filter((r) => r.why === "settle");
  assert.deepEqual(rows.map((r) => [r.kind, r.kind === "tool" ? r.name : r.why]), [["model", "door"], ["model", "point"], ["model", "settle"], ["tool", "state_office"], ["model", "settle"], ["model", "decide"], ["model", "do"], ["model", "tell"]]);
  assert.ok(rows[0].input.includes(said));
  assert.ok(!main[1].input.includes(said));
  assert.match(main[1].input, /^tool: /);
});

test("下一回合：以前的来往只记几条多少字", async () => {
  const db = fakeDb(), log = callLog({ sql: db.sql });
  await withFetch(() => stream({ content: "ok" }), () => log.run(() => gateway({ system: "", note: "", tools: [], messages: [{ role: "user", content: "first" }, { role: "assistant", content: "answer" }, { role: "user", content: "second" }] })));
  await log.save();
  assert.equal(db.rows()[0].input, "[2 earlier messages, 28 characters]\n\nuser: second");
});
