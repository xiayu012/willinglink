import assert from "node:assert/strict";
import { POST } from "@/app/api/open/prefill/route";

// 没有模型 key 时：「自己写信」把原话当作情况；其它功能抽不出就返回空；坏请求不崩。
delete process.env.GEMINI_API_KEY;
const ask = (body: unknown) => POST(new Request("https://fretgone.com/api/open/prefill", { method: "POST", body: JSON.stringify(body) })).then((r) => r.json() as Promise<{ values?: Record<string, string> }>);

async function main() {
  assert.deepEqual((await ask({ feature: "free-letter", text: "The board ignored me for months." })).values, { situation: "The board ignored me for months." });
  assert.deepEqual((await ask({ feature: "tow-notice", text: "My car was towed" })).values, {});
  assert.deepEqual((await ask({ feature: "no-such-feature", text: "hello" })).values, {});
  assert.deepEqual((await ask({ feature: "free-letter", text: "  " })).values, {});
  const bad = await POST(new Request("https://fretgone.com/api/open/prefill", { method: "POST", body: "not json" }));
  assert.equal(bad.status, 400);
  console.log("prefill ok");
}
main();
