import assert from "node:assert/strict";
import { charge, chargeGemini, metered } from "./meter";

(async () => {
  const [a, b] = await Promise.all([
    metered(async () => { charge(0.001, true); await new Promise((r) => setTimeout(r, 5)); chargeGemini("gemini-3.5-flash-lite", { promptTokenCount: 1_000_000, candidatesTokenCount: 0 }); return "a"; }),
    metered(async () => { charge(0.002); return "b"; }),
  ]);
  // 两段同时进行的对话各记各的；付费线路单独有数
  assert.deepEqual([a.value, Number(a.usd.toFixed(3)), a.paid, a.calls], ["a", 0.301, 0.001, 2]);
  assert.deepEqual([b.value, b.usd, b.paid, b.calls], ["b", 0.002, 0, 1]);
  charge(5); // 不在任何一段对话里：不出错、不计入
  console.log("meter ok");
})();
