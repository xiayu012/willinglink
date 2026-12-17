import assert from "node:assert/strict";
import { checkInput, explainPolicy, toExplained } from "./insurance-explain";

// 输入检查
assert.match(checkInput({}) || "", /Paste the text/);
assert.match(checkInput({ text: "x".repeat(30_001) }) || "", /too long/);
assert.match(checkInput({ file: { mime: "text/html", base64: "AAAA" } }) || "", /PDF, JPG/);
assert.match(checkInput({ file: { mime: "application/pdf", base64: "A".repeat(4_200_000) } }) || "", /too large/);
assert.match(checkInput({ file: { mime: "application/pdf", base64: "no spaces allowed!" } }) || "", /too large/);
assert.equal(checkInput({ text: "Master policy declarations" }), null);
assert.equal(checkInput({ file: { mime: "image/png", base64: "iVBORw0KGgo=" } }), null);

// 模型输出收拾
assert.equal(toExplained(null), null);
assert.equal(toExplained({ kind: "bogus" }), null);
const r = toExplained({
  kind: "master_policy",
  summary: "  Master\npolicy\u0000 from Acme.  ",
  covers: ["Building structure", "", 5, "x".repeat(500)],
  notCovered: ["Earthquake: not shown"],
  limits: [{ label: "Building", value: "$4,000,000" }, { label: "", value: "x" }, "junk"],
  deductibles: [{ label: "Water", value: "$25,000" }],
  whoPaysFirst: "Not shown.",
  youMayNeed: Array.from({ length: 20 }, (_, i) => `item ${i}`),
  questionsForBoard: ["Does it cover walls-in?"],
});
assert.ok(r);
assert.equal(r.summary, "Master policy from Acme.");
assert.equal(r.covers.length, 2);
assert.equal(r.covers[1].length, 200);
assert.deepEqual(r.limits, [{ label: "Building", value: "$4,000,000" }]);
assert.equal(r.youMayNeed.length, 8);

async function main() {
// 解释流程：模型失败、输出坏、成功
const bad = await explainPolicy({ text: "" });
assert.equal(bad.ok, false);
const failed = await explainPolicy({ text: "dec page" }, async () => { throw new Error("boom"); });
assert.equal(failed.ok, false);
const junk = await explainPolicy({ text: "dec page" }, async () => ({ nope: 1 }));
assert.equal(junk.ok, false);
const good = await explainPolicy({ text: "dec page", home: "condo" }, async (input) => {
  assert.equal(input.home, "condo");
  return { kind: "other", summary: "s", covers: [], notCovered: [], limits: [], deductibles: [], whoPaysFirst: "", youMayNeed: [], questionsForBoard: [] };
});
assert.equal(good.ok, true);
console.log("insurance explain ok");
}
main().catch((e) => { console.error(e); process.exit(1); });
