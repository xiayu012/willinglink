import assert from "node:assert/strict";
import { generateWithRetry, isRetryable } from "./gemini-call";

const ok = { text: "{}" } as never;
async function main() {
  assert.equal(isRetryable(new Error('{"error":{"code":503,"message":"This model is currently experiencing high demand"}}')), true);
  assert.equal(isRetryable(new Error("You exceeded your current quota")), true);
  assert.equal(isRetryable(new Error("This operation was aborted")), true);
  assert.equal(isRetryable(new Error("models/x is no longer available to new users")), true);
  assert.equal(isRetryable(new Error("Invalid JSON")), false);

  // 第一次 503，第二次成功：同一个模型重试
  const seen: string[] = [];
  let n = 0;
  const flaky = { models: { generateContent: async (p: { model?: string }) => { seen.push(String(p.model)); if (++n === 1) throw new Error("503 high demand"); return ok; } } };
  assert.equal(await generateWithRetry(flaky as never, { model: "primary", contents: "x" }, 5000), ok);
  assert.deepEqual(seen, ["primary", "primary"]);

  // 主模型一直 503：换备用模型
  const seen2: string[] = [];
  const down = { models: { generateContent: async (p: { model?: string }) => { seen2.push(String(p.model)); if (p.model === "primary") throw new Error("503 high demand"); return ok; } } };
  assert.equal(await generateWithRetry(down as never, { model: "primary", contents: "x" }, 5000), ok);
  assert.deepEqual(seen2, ["primary", "primary", "gemini-3.1-flash-lite"]);

  // 不可重试的错误直接抛
  const bad = { models: { generateContent: async () => { throw new Error("Invalid argument"); } } };
  await assert.rejects(() => generateWithRetry(bad as never, { model: "primary", contents: "x" }, 5000), /Invalid argument/);
  console.log("gemini-call ok");
}
main().catch((e) => { console.error(e); process.exit(1); });
