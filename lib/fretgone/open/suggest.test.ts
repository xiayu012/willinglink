import assert from "node:assert/strict";
import { suggest, suggestFallback } from "./suggest";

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
  assert.deepEqual(vague.map((s) => s.id), ["free-letter"]);

  // 董事自己说话：不推业主向董事会要东西的功能，只给董事这边的或“自己写信”（中英文）
  for (const said of ["As board president I received complaints about cardboard in the trash and I want to start fining owners", "作为业主委员会主席，我收到不少投诉，我准备开始开罚单了，这样做合理吗？", "I am the treasurer and our neighbor upstairs plays loud music"]) {
    const ids = (await suggest(said)).map((s) => s.id);
    assert.ok(ids.length >= 1 && ids.every((id) => ["board-dues-notice", "group-action", "free-letter", "developer-turnover", "board-seats"].includes(id)), `${said} -> ${ids}`);
  }
  // 不重复、不超过五个、空输入没有结果
  assert.equal(new Set(suggestFallback("the hoa towed my car").map((s) => s.id)).size, suggestFallback("the hoa towed my car").length);
  assert.deepEqual(await suggest("   "), []);
  console.log("suggest ok");
}
main();

// 2026-12-18 人工标的 50 帖里漏认的董事口吻
import { boardVoice, guard } from "./suggest";
for (const s of ["Was recently volunteered /elected onto the HOA board for my neighborhood", "I am on my HOA's board and we have a disgruntled homeowner", "The email was mistakenly sent to me as HOA president", "We manage the HOA and are selling", "I'm new to the board of my HOA"]) assert.equal(boardVoice(s), true, s);
for (const s of ["The board fined me $50 for a bird house", "My HOA board will not answer my emails", "I want to run for the board next year"]) assert.equal(boardVoice(s), false, s);

// 代码把关：明确说到的功能补上并排第一；凑数的拿掉；不相干的不动
const sug = (id: string) => ({ id, title: id, what: "x.", href: `/#${id}-preview` });
assert.deepEqual(guard("My upstairs neighbor's pipe leaked into my condo and ruined the ceiling", ["neighbor-leak", "damage", "project-oversight", "water-start"].map(sug)).map((p) => p.id), ["neighbor-leak", "damage"]);
assert.deepEqual(guard("Is this a conflict of interest? Our manager is also a real estate agent", ["group-action"].map(sug)).map((p) => p.id), ["conflict-notice", "group-action"]);
assert.deepEqual(guard("I own a condo and was wondering if I am able to rent it out", ["records"].map(sug)).map((p) => p.id), ["rental-request", "records"]);
assert.deepEqual(guard("The board announced a special assessment for a re-roof project", ["project-oversight", "assessment-increase"].map(sug)).map((p) => p.id), ["project-oversight", "assessment-increase"]);
assert.deepEqual(guard("They cut down my tree without permission", ["unauthorized-work"].map(sug)).map((p) => p.id), ["unauthorized-work"]);
assert.deepEqual(guard("Curbs painted red on our street", ["street-parking", "unauthorized-work"].map(sug)).map((p) => p.id), ["street-parking"]);

// 模型不可用时（测试里没有 key）：话里明说“conflict of interest”也要挑到利益冲突
assert.equal(suggestFallback("How can I explain a conflict of interest of a board member to my neighbors?")[0].id, "conflict-notice");
