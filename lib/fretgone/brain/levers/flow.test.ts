import assert from "node:assert/strict";
import { findFlow, FLOOR } from "./flow";

// 假向量：只考挑法（过线、排序、不够近就空）。真向量下的分数线没考过。
const flows = [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }];
const at: Record<string, number[]> = { A: [1, 0], B: [0.8, 0.6], C: [0, 1], near: [1, 0], far: [-1, 0] };
const near = async (texts: string[]) => texts.map((t) => at[t]);
const store = { get: async () => new Map<string, number[]>(), put: async () => {} };

(async () => {
  assert.deepEqual(await findFlow("near", { flows, near, store }), [{ id: "a", score: 1 }, { id: "b", score: 0.8 }]);
  assert.deepEqual(await findFlow("far", { flows, near, store }), []);
  assert.ok(FLOOR > 0.5);
  assert.deepEqual(await findFlow("near", { flows, near: async () => { throw new Error("down"); }, store }), []);
  console.log("ok: flow");
})();
