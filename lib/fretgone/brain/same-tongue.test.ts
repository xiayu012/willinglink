// 代码添的话跟着 AI 的语言和称呼走；信、给法院的材料不动；翻过的记着。
import assert from "node:assert/strict";
import { test } from "node:test";
import type { BrainState } from "./brain";
import { cleanTold, sameTongue, toldBefore } from "./same-tongue";

const LINE = "We emailed the camera link to ann@x.com. Reply YES to start it, and nothing goes out before that.";
const LETTER = "\u2063\u2063\u2063\nSubject: Fence\n\nDear Board,\n\nPlease send me the rule that you rely on for this fine.\n\u2063\u2063";
const reply = (spoken: string, line: string) => { const text = `${spoken}\n\n${line}\n\n${LETTER}`; return { text, steps: [] as string[], usd: 0, state: { drafts: [], messages: [{ role: "user", content: "x" }, { role: "assistant", content: text }] } as BrainState }; };
const helper = (answer: (list: string[]) => unknown) => { let n = 0; return { n: () => n, call: (async (a: { messages: { content: string }[] }) => { n++; return { usd: 0.001, message: { role: "assistant", content: JSON.stringify(answer(JSON.parse(a.messages[0].content.split("\n\n").slice(1).join("\n\n")))) } }; }) as never }; };
const ES = "No pagues todavía. La carta para la junta está abajo.", ES_LINE = "Enviamos el enlace de la cámara a ann@x.com. Responde YES para empezar; antes no sale nada.";

test("西班牙文：一次翻好，信一个字不动，记下来不翻第二遍", async () => {
  const h = helper(() => [ES_LINE]), got = await sameTongue(reply(ES, LINE), ES, "", h.call);
  assert.equal(got.text, `${ES}\n\n${ES_LINE}\n\n${LETTER}`);
  assert.equal(got.state.messages[1].content, got.text);
  assert.ok(toldBefore(got.state, LINE) && got.usd > 0);
  const again = reply(ES, LINE);
  const second = await sameTongue({ ...again, state: { ...again.state, told: cleanTold(got.state.told) } }, ES, "", h.call);
  assert.deepEqual([second.text, h.n()], [got.text, 1]);
});

test("翻丢了邮箱、翻不成：留英文；给法院的材料不翻", async () => {
  for (const h of [helper(() => ["Enviamos el enlace. Responde para empezar el registro."]), helper(() => []), { call: (async () => null) as never }]) assert.ok((await sameTongue(reply(ES, LINE), ES, "", h.call)).text.includes(LINE));
  const h = helper(() => [ES_LINE]);
  await sameTongue(reply(ES, LINE), ES, `STATEMENT\n\n${LINE}`, h.call);
  assert.equal(h.n(), 0);
});

test("中文跟着 AI 的称呼；英文什么都不问", async () => {
  const h = helper(() => []), zh = "这封信我们可以替您寄，并盯着对方回没回。";
  const got = await sameTongue(reply("你先别付钱，照片留好。", zh), "你先别付钱，照片留好。", "", h.call);
  assert.ok(got.text.includes("可以替你寄") && toldBefore(got.state, zh));
  assert.ok((await sameTongue(reply("您先别付钱，照片留好。", zh), "您先别付钱，照片留好。", "", h.call)).text.includes("可以替您寄"));
  await sameTongue(reply("Do not pay yet. The letter is below.", LINE), "Do not pay yet. The letter is below.", "", h.call);
  assert.equal(h.n(), 0);
});
