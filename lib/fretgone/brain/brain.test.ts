import assert from "node:assert/strict";
import { cleanBrainState, talk } from "./brain";
import type { gateway, GatewayMessage } from "./gateway";
import { openFile, searchProject } from "./project";

// 假模型按剧本回：测的是循环和硬约束，不是它会不会说话。
const script = (...replies: Partial<GatewayMessage>[]): typeof gateway => async ({ onText }) => {
  const m = { role: "assistant" as const, content: null, ...replies.shift() };
  if (m.content) onText?.(m.content);
  return { usd: 0.01, message: m };
};
const call = (name: string, args: object) => ({ id: `c-${name}`, type: "function" as const, function: { name, arguments: JSON.stringify(args) } });

(async () => {
  let heard = "";
  const a = await talk(undefined, "They towed my car in Texas, $480", {
    onText: (p) => { heard += p; },
    call: script({ content: "I hear you.", tool_calls: [call("read_feature", { ids: ["tow-notice"], state: "Texas" })] }, { content: "Want the letter?", tool_calls: [call("offer_feature", { id: "tow-notice" })] }),
  });
  assert.ok(a);
  assert.equal(a.text, "I hear you.\n\nWant the letter?");
  assert.equal(heard, a.text);
  assert.equal(a.offer, "tow-notice");
  assert.equal(a.drafts.length, 0);
  assert.match(String(a.state.messages.find((m) => m.role === "tool")?.content), /The letter it writes/);

  // 写信：正文来自功能自己的函数；他没说过的名字不收；没有的功能不认
  const b = await talk(a.state, "Yes", { call: script({ tool_calls: [call("draft_letter", { id: "tow-notice", facts: { state: "Texas", amount: "$480", name: "Made Up" } }), call("offer_feature", { id: "nope" })] }, { content: "Here it is." }) });
  assert.ok(b);
  assert.equal(b.offer, undefined);
  assert.equal(b.drafts[0].values.amount, "$480");
  assert.equal(b.drafts[0].values.name, undefined);
  assert.match(b.drafts[0].body ?? "", /\$480/);

  assert.equal(await talk(undefined, "hi", { call: async () => null }), null);
  assert.equal(cleanBrainState({ messages: [{ role: "system", content: "x" }] }), undefined);
  assert.equal(cleanBrainState(JSON.parse(JSON.stringify(b.state)))?.drafts[0].values.amount, "$480");
  // 项目本身能翻：搜得到、打得开；测试和会话样本不开，也跳不出这几个目录
  const found = searchProject("receiver ORS 94.642");
  assert.ok(found.hits.length > 0);
  const opened = openFile(found.hits[0].at);
  assert.ok("text" in opened && opened.text.length > 100);
  for (const f of ["../../.env.local", ".env.local", "lib/fretgone/brain/brain.test.ts", "lib/chat/coliving/evals/schema.ts"]) assert.ok("error" in openFile(f), f);
  console.log("brain ok");
})();
