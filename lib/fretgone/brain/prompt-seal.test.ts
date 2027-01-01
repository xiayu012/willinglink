// jimmy 2026-12-29：改提示词，不管加字还是减字，都把斧头案五步跑满看一遍；更差就撤回，更好才留。
// 好坏由人（或 Claude）读回话判断，这里只管一件事：提示词变了、斧头案没跑过，就过不了。
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { DESK_TOOLS } from "./desk";
import * as W from "./own-words";
import { THINGS, type Thing } from "./things";

/** 跑过斧头案、看过比以前好，才把新指纹写在这里，verdict 写一句好在哪。 */
const SEAL = { print: "5d76b1330b8d7a2b", axe: "2026-12-31", verdict: "只删了价格页里指向已撤页脚链接的那一句（留着就是假话）。斧头帖没翻价格页，回话照旧：先说斧头是刑事问题、起草保护令、提防反告。" };

test("提示词变了，要先跑斧头案", () => {
  const page = (t: Thing): unknown => [t.id, t.line, t.page, (t.inside ?? []).map(page)];
  const words = [W.WHOLE_MATTER, W.GOAL, W.ONE_POINT, W.SETTLE_IT, W.WHAT_NOW, W.WHAT_NEXT, W.CARRY_OUT, W.TELL_THEM, W.ANSWER_THEM, DESK_TOOLS, THINGS.map(page)];
  const print = createHash("sha256").update(JSON.stringify(words)).digest("hex").slice(0, 16);
  assert.equal(print, SEAL.print, `五步的问话、工具说明或目录变了（新指纹 ${print}）。先跑斧头案：npx tsx scripts/stand-in/mother.ts --posts axe --tag 改了什么 …（scripts/stand-in/README.md），跟上一次的回话并排读。更差就撤回；更好才更新 SEAL。`);
});
