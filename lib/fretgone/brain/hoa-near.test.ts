// 存档对话的相关度（hoa-near.ts）：只拿他说的话、抹掉邮箱；按比的那一段算；没读出话的不记。
import assert from "node:assert/strict";
import { test } from "node:test";
import { HOA, markNearness, nearness, wordsOf } from "./hoa-near";

process.env.AI_GATEWAY_API_KEY = "test";
const state = (text: string) => JSON.stringify({ drafts: [], messages: [], cid: "abcdef123456", chat: { seen: 2, messages: [{ role: "user", content: `Today: 2026-12-28.\n\n${text}\n\nWhat it turns on: ours` }, { role: "assistant", content: [{ type: "text", text: "our words" }] }] } });
const asked: string[][] = [];
/** 第一个是比的那一头；“far”那段跟它垂直。顺序故意打乱。 */
const embed = (async (_: unknown, init: RequestInit) => { const { input } = JSON.parse(String(init.body)) as { input: string[] }; asked.push(input); return new Response(JSON.stringify({ data: input.map((t, index) => ({ index, embedding: t.includes("far") ? [0, 1] : [1, 0] })).reverse() })); }) as typeof fetch;

test("只拿他自己说的话，邮箱抹掉；坏的存档不炸", () => {
  const got = wordsOf(state("They fined me. Write to dana@example.com"));
  assert.match(got, /They fined me/);
  assert.ok(!/dana@example|our words|What it turns on|Today:/.test(got), got);
  assert.equal(wordsOf("not json"), "");
  // 以前的存档只有 messages。
  assert.equal(wordsOf(JSON.stringify({ drafts: [], messages: [{ role: "user", content: "They towed my car." }, { role: "assistant", content: "our words" }] })), "They towed my car.");
});

test("越近数越大；比的那一段讲的是 HOA", async () => {
  assert.match(HOA, /owners pay dues to the association/);
  assert.deepEqual(await nearness(["near", "far"], embed), [1, 0]);
});

test("每段记一行；一句话都没有的不记、不送去算；没有要算的不调接口", async () => {
  const wrote: unknown[][] = [];
  const db = (rows: object[]) => (async (q: TemplateStringsArray, ...v: unknown[]) => (q.join("").includes("insert") ? (wrote.push(v), []) : rows)) as never;
  asked.length = 0;
  assert.equal(await markNearness(embed, db([{ step: "web:1", cid: "a", detail: "broken" }, { step: "web:2", cid: "b", detail: state("They fined me") }])), 1);
  assert.deepEqual(wrote, [["web:2", "b", "1"]]);
  assert.equal(asked[0].length, 2);
  await markNearness(embed, db([]));
  assert.equal(asked.length, 1);
});
