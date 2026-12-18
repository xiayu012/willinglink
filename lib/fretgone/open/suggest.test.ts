import assert from "node:assert/strict";
import { suggest, suggestFallback } from "./suggest";

// 没有模型时（测试里没有 key）：搜索框只给功能，每条都带名字、一句说明、链接；挑不出就给“自己写信”，从不为空。
delete process.env.GEMINI_API_KEY;

async function main() {
  const loud = await suggest("my neighbor keeps renting their unit on Airbnb against the rules");
  assert.equal(loud[0].id, "neighbor-rules");
  assert.ok(loud.length >= 1 && loud.length <= 3);
  for (const s of loud) assert.ok(s.title && s.what && s.href.startsWith("/"));

  const fine = await suggest("I got a fine I do not agree with");
  assert.equal(fine[0].id, "fine-dispute");

  const vague = await suggest("something weird is going on");
  assert.deepEqual(vague.map((s) => s.id), ["free-letter"]);

  // 不重复、不超过三个、空输入没有结果
  assert.equal(new Set(suggestFallback("the hoa towed my car").map((s) => s.id)).size, suggestFallback("the hoa towed my car").length);
  assert.deepEqual(await suggest("   "), []);
  console.log("suggest ok");
}
main();
