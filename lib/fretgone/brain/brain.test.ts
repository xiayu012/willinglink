import assert from "node:assert/strict";
import { cleanBrainState, talk } from "./brain";
import type { gateway, GatewayMessage } from "./gateway";
import { ownerWords } from "./owner-words";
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
  const found = await searchProject("receiver ORS 94.642");
  assert.ok(found.hits.length > 0);
  const opened = await openFile(found.hits[0].at);
  assert.ok("text" in opened && opened.text.length > 100);
  for (const f of ["../../.env.local", ".env.local", "lib/fretgone/brain/brain.test.ts", "lib/chat/coliving/evals/schema.ts"]) assert.ok("error" in (await openFile(f)), f);
  // 老板原话：没钥匙就没有；有钥匙时读得到，电话邮箱遮掉
  assert.deepEqual(await ownerWords(), []);
  process.env.XIA_MIND_TOKEN = "t";
  const lines = await ownerWords(async () => new Response("# jimmy\n前言\n\n[2026-12-19T01:00:00Z] (领域:产品 类型:指令)\n业主打给我 415-555-0134 或 a.b@example.com\n\n[2026-12-19T02:00:00Z] (领域:环境操作 类型:指令)\n你操作我电脑\n\n[2026-12-19T03:00:00Z] (领域:产品 类型:指令)\n密钥放在桌面\n\n[2026-12-19T04:00:00Z] (领域:业主心理 类型:观点)\n业主很累"));
  delete process.env.XIA_MIND_TOKEN;
  assert.equal(lines[1], "业主打给我 [phone hidden] 或 [email hidden]");
  assert.match(lines.join("\n"), /业主很累/);
  assert.doesNotMatch(lines.join("\n"), /操作我电脑|密钥|前言/);
  console.log("brain ok");
})();
