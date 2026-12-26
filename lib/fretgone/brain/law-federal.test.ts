import assert from "node:assert/strict";
import { FEDERAL_MAX, federalPick, lawCode } from "./law-search";

const row = (id: string, dist: number) => ({ id, dist });
const state = Array.from({ length: 20 }, (_, i) => 0.3 + i * 0.01); // 第 12 段在 0.41

// 不沾边的联邦条文（比本州第 12 段还远）不带进来。
assert.deepEqual(federalPick(state, [row("far", 0.6)]), []);
// 沾边的带进来，近的在前。
assert.deepEqual(federalPick(state, [row("b", 0.4), row("a", 0.2)]).map((r) => r.id), ["a", "b"]);
// 最多几段有上限。
assert.equal(federalPick(state, Array.from({ length: 9 }, (_, i) => row(`x${i}`, 0.1))).length, FEDERAL_MAX);
// 本州一段也没有（库里没收的辖区），联邦照给。
assert.equal(federalPick([], [row("a", 0.9)]).length, 1);
// 没说州也能查联邦法。
assert.deepEqual([lawCode(""), lawCode("Florida"), lawCode("TX"), lawCode("not sure")], ["US", "FL", "TX", "US"]);
console.log("law-federal ok");
