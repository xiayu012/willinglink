// 各州结论表接到查法条上：每个主题文件都有一句英文；结论照抄；挑不挑得出、给过的不再给。
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { line, tableFor, TOPICS } from "./law-table";
import type { gateway } from "./gateway";

test("law-sweeps 里每个主题都登记了，名字对得上", async () => {
  const files = readdirSync(new URL("../../../workers/gmail/law-sweeps/", import.meta.url)).filter((f) => f.endsWith(".mjs")).map((f) => f.slice(0, -4));
  assert.deepEqual(Object.keys(TOPICS).sort(), files.sort());
  for (const [, [what, load]] of Object.entries(TOPICS)) { assert.match(what, /^[\x20-\x7e]{10,200}$/); assert.ok((await load()).default); }
});

const sweep = { checked: "2026-01-01", where: { Ohio: { has: "§1.2", quote: "shall not", url: "https://example.org/a" }, Iowa: { none: true, url: "https://example.org/b" }, Utah: { blocked: "x", url: "https://example.org/c" } } };

test("有、读过没有、读不到，三样写法", () => {
  assert.match(line("OH", "A thing", sweep), /Ohio: FOUND, §1\.2\. The text reads: "shall not" https:\/\/example\.org\/a Checked 2026-01-01\./);
  assert.match(line("IA", "A thing", sweep), /NOT FOUND in what we read \(https:\/\/example\.org\/b\)\. That does not prove/);
  assert.equal(line("UT", "A thing", sweep), "");
  assert.equal(line("TX", "A thing", sweep), "");
});

test("挑中的主题给一次；编出来的主题名、没说州都不给", async () => {
  let asked = 0;
  const call = (async () => { asked++; return { usd: 0, message: { role: "assistant", content: null, tool_calls: [{ id: "1", type: "function", function: { name: "pick", arguments: JSON.stringify({ topics: ["no-such", "constructor", "late-fees"] }) } }] } }; }) as unknown as typeof gateway;
  const seen = new Set<string>();
  const first = await tableFor(call, "Florida", "Is there a cap on late fees?", seen);
  assert.deepEqual(first.topics, ["late-fees"]);
  assert.match(first.text, /Florida: FOUND/);
  assert.equal((await tableFor(call, "FL", "late fees again", seen)).text, "");
  assert.equal((await tableFor(call, "", "late fees", seen)).text, "");
  assert.equal(asked, 2);
});
