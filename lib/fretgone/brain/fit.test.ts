import assert from "node:assert/strict";
import { cutText, fit, MOST } from "./fit";

const passage = (state: string, i: number) => ({ name: `${state}${i}`, state, text: "Pool rules apply. ".repeat(90) });
// 样本：整段、两组都留最近的、写明丢了几段。
const samples = { passages: [...[0, 1, 2, 3, 4].map((i) => passage("CA", i)), ...[0, 1, 2, 3, 4].map((i) => passage("TX", i))], how: "x" };
const got = JSON.parse(fit(samples, "CA"));
assert.ok(JSON.stringify(got).length <= MOST);
assert.deepEqual(got.passages.map((p: { name: string }) => p.name), ["CA0", "CA1", "CA2", "CA3", "TX0", "TX1", "TX2"]);
assert.equal(got.left_out, 3);
assert.equal(got.passages[6].text, samples.passages[0].text);
assert.equal(got.how, "x");
// 装得下的原样。
assert.equal(fit({ passages: ["a"] }), '{"passages":["a"]}');
// 招和提醒两张单子都留。
const moves = JSON.parse(fit({ moves: Array(12).fill("m".repeat(900)), notes: Array(5).fill("n".repeat(900)) }));
assert.ok(moves.notes.length === 5 && moves.left_out > 0);
// 一段就超长：切在句末。读法超长时尾巴的 how 还在。
const law = JSON.parse(fit({ reading: "A rule. ".repeat(3000), how: "keep me" }));
assert.ok(law.reading.includes("A rule.\n[") && law.how === "keep me" && JSON.stringify(law).length <= MOST);
const features = JSON.parse(fit([{ id: "a", notes: "Note.\n".repeat(3000) }, { id: "b" }]));
assert.equal(features[0].id, "a");
const file = JSON.parse(fit({ from: 1, to: 200, text: `${'"'.repeat(80)}\n`.repeat(200) }));
assert.equal(file.to, file.text.split("\n").length - 2 + 1);
assert.match(cutText("One. Two. Three is long enough to be cut off here.", 48), /^One\.\n\[\d+ characters left out\]$/);
// 一个句末都没有的（扫描件）：切在字上，不整段丢掉。
assert.ok(cutText("scanned words without an end ".repeat(60), 1000).length > 900);
console.log("ok: fit");
