import assert from "node:assert/strict";
import { test } from "node:test";
import { bullets, ownersSay, PITCH, tsQuery } from "./owner-talk";

const thread = { url: "https://www.reddit.com/r/HOA/comments/abc/x/", title: "Which manager?", year: 2024, replies: ["Small local firms did better for us.", "I work for a management company, DM me."] };
const reply = (content: string) => ({ message: { role: "assistant" as const, content }, usd: 0.001 });

test("检索词只留字母数字，组内任一、组间都要", () => {
  assert.equal(tsQuery([["Management company", "property manager"], ["recommend'); drop"], [""]]), "(management <-> company | property <-> manager) & (recommend <-> drop)");
});

test("软文和自荐认得出，普通经历不挡", () => {
  assert.ok(PITCH.test("I work for a company in the area. Email me if you want."));
  assert.ok(PITCH.test("reach me at jane@example.com"));
  assert.ok(!PITCH.test("We use Associa and love them. But every branch is different."));
});

test("链接和年份由代码接，没对上帖子号的那条不要，模型写的网址去掉", () => {
  const got = bullets("- 有业主说小公司好 http://evil.example [1.1]\n- 编的一条\n- 另一条 [9.1]", [thread], true);
  assert.deepEqual(got.lines, [`- 有业主说小公司好 [2024 年原帖](${thread.url})`]);
  assert.deepEqual(got.plain, ["- 有业主说小公司好（2024 年）"]);
  assert.deepEqual(got.sources, [{ name: "2024 年原帖：Which manager?", where: "reddit.com", url: thread.url, passage: thread.replies[0] }]);
  assert.equal(bullets("- x [1]", [thread], false).sources[0].passage, undefined);
});

test("软文不递给模型；翻不到、没用、出错都是空的", async () => {
  const asked: string[] = [];
  const call = (async (a: { system: string; messages: { content: string }[] }) => {
    asked.push(a.messages[0].content);
    return reply(a.system.startsWith("Give") ? '{"groups":[["manager"]]}' : "- Some owners like small firms [1.1]");
  }) as never;
  const got = await ownersSay(call, "Which manager?", false, async () => [thread]);
  assert.match(got.text, /2024 thread/);
  assert.ok(!asked[1].includes("DM me"));
  assert.equal((await ownersSay(call, "q", false, async () => [])).text, "");
  assert.equal((await ownersSay(call, "q", false, async () => { throw new Error("db down"); })).text, "");
});

test("最多两条；讲法律怎么规定的整条不要，律师、报警、起诉这类经历照留", () => {
  const got = bullets("- They also mention a 10% state minimum reserve contribution [1.1]\n- 一位业主说州里规定上限 5% [1.1]\n- Texas law only allows 5% a year [1.1]\n- Ask a lawyer before suing [1.1]\n- The vendor knows Washington law [1.1]\n- Third kept out [1.1]", [thread], false);
  assert.deepEqual(got.plain, ["- Ask a lawyer before suing (2024)", "- The vendor knows Washington law (2024)"]);
});

test("空括号收掉；说“回复里没讲到”的不算业主的话", () => {
  const got = bullets("- None of the replies address this [1.1]\n- A fountain helps ([1.1]). [1.1]", [thread], false);
  assert.deepEqual(got.plain, ["- A fountain helps. (2024)"]);
});
