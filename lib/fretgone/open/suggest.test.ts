import assert from "node:assert/strict";
import { suggest, suggestFallback, fromSmart } from "./suggest";

// 没有模型时（测试里没有 key）：搜索框只给功能，每条都带名字、一句说明、链接；挑不出就给“自己写信”，从不为空。
delete process.env.GEMINI_API_KEY;

async function main() {
  const loud = await suggest("my neighbor keeps renting their unit on Airbnb against the rules");
  assert.equal(loud[0].id, "neighbor-rules");
  assert.ok(loud.length >= 1 && loud.length <= 5);
  for (const s of loud) assert.ok(s.title && s.what && s.href.startsWith("/"));

  const fine = await suggest("I got a fine I do not agree with");
  assert.equal(fine[0].id, "fine-dispute");

  const vague = await suggest("something weird is going on");
  assert.deepEqual(vague.map((s) => s.id), []); // 没有合适的功能就是空，不再塞“自己写信”

  // 董事自己说话：不推业主向董事会要东西的功能，只给董事这边的或“自己写信”（中英文）
  for (const said of ["As board president I received complaints about cardboard in the trash and I want to start fining owners", "作为业主委员会主席，我收到不少投诉，我准备开始开罚单了，这样做合理吗？", "I am the treasurer and our neighbor upstairs plays loud music"]) {
    const ids = (await suggest(said)).map((s) => s.id);
    assert.ok(ids.every((id) => ["board-dues-notice", "group-action", "developer-turnover", "board-seats"].includes(id)), `${said} -> ${ids}`);
  }
  // 不重复、不超过五个、空输入没有结果
  assert.equal(new Set(suggestFallback("the hoa towed my car").map((s) => s.id)).size, suggestFallback("the hoa towed my car").length);
  assert.deepEqual(await suggest("   "), []);
  // 说话的人由模型判断：业主（即使说了 our board）拿到对口的功能；模型说是管协会的人，只留给董事和物业用的功能，一个不剩就给“自己写信”
{
  const ids = (x: { id: string }[]) => x.map((i) => i.id);
  assert.deepEqual(ids(fromSmart({ features: ["rules-vote", "free-letter"], speaker: "resident" })), ["rules-vote"]);
  assert.deepEqual(ids(fromSmart({ features: ["rules-vote"], speaker: "unknown" })), ["rules-vote"]);
  assert.deepEqual(ids(fromSmart({ features: ["fine-dispute", "board-dues-notice"], speaker: "board" })), ["board-dues-notice"]);
  assert.deepEqual(ids(fromSmart({ features: ["fine-dispute"], speaker: "board" })), []);
  assert.deepEqual(ids(fromSmart({ features: ["free-letter"], speaker: "resident" })), []); // 自由写信已不由导购提供
  assert.deepEqual(ids(fromSmart({ features: ["no-such-tool"], speaker: "resident" })), []);
}
console.log("suggest ok");
}
main();

// 2026-12-18 人工标的 50 帖里漏认的董事口吻
import { boardVoice } from "./suggest";
for (const s of ["Was recently volunteered /elected onto the HOA board for my neighborhood", "I am on my HOA's board and we have a disgruntled homeowner", "The email was mistakenly sent to me as HOA president", "We manage the HOA and are selling", "I'm new to the board of my HOA"]) assert.equal(boardVoice(s), true, s);
for (const s of ["The board fined me $50 for a bird house", "My HOA board will not answer my emails", "I want to run for the board next year"]) assert.equal(boardVoice(s), false, s);
