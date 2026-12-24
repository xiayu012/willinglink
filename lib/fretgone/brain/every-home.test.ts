import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { talk } from "./brain";
import { needsEveryHome } from "./every-home";

// 第 43 帖那种（r/HOA 15xszmo，改写）：500 多户要投票追认没登记的章程。
const POST_43 = "I live in an HOA in upstate New York, 500+ townhouses. The board suddenly sent out a letter: WE NEED TO VOTE, PLEASE VOTE 'YES' to approve the 1988 governing documents, because the bank won't give a loan for the roofs. Does my HOA even exist?";
assert.equal(needsEveryHome(POST_43)?.fork, "put-it-to-every-home");

for (const [said, fork] of [
  ["The board of our Texas HOA passed a $4,000 special assessment without a vote of the owners.", "put-it-to-every-home"],
  ["Our condo board wants to amend the bylaws and every owner has to vote on it.", "put-it-to-every-home"],
  ["董事会没经过业主投票就加收了一笔摊派。", "put-it-to-every-home"],
  ["We keep missing quorum at our HOA election and the same directors stay.", "run-the-vote"],
  ["We are trying to recall the HOA president and need to collect proxies from owners.", "run-the-vote"],
  ["我们协会改选总是人数不够。", "run-the-vote"],
  ["Several of us in the condo got the same letter from the board.", "others-have-it-too"],
  ["My neighbors are also upset about the HOA's new towing.", "others-have-it-too"],
  ["小区协会乱收费，好几户都遇到了。", "others-have-it-too"],
] as const) assert.equal(needsEveryHome(said)?.fork, fork, said);
assert.equal(needsEveryHome("Our HOA election is Friday and I want someone to watch the count.")?.add, "who-handles");
assert.equal(needsEveryHome("小区协会选举，我们要监票。")?.add, "who-handles");

// 纯个人的事一律不加。
for (const said of [
  "My HOA fined me $500 for my fence. Can I dispute it?",
  "The HOA fined me for a shed but my neighbors have sheds and weren't fined.",
  "The board denied my application to install solar panels.",
  "I got a late fee on my dues and I paid on time.",
  "My neighbors are loud at night and the HOA does nothing.",
  "I want to see the HOA's financial records.",
  "I have a roof leak and the association won't fix it.",
  "The board election is next month, can I run?",
  "I'm a tenant and several of us got the same HOA fine.",
  "协会罚了我家 200 块停车费。",
  "Several of us at work got the same parking ticket.",
]) assert.equal(needsEveryHome(said), null, said);

for (const said of [POST_43, "We keep missing quorum at our HOA election.", "Several of us in the condo got the same letter."]) {
  const e = needsEveryHome(said)!;
  for (const id of [e.add, ...e.has]) assert.ok(ALL_FEATURES.some((f) => f.id === id), id);
}

// 整个一轮演到车里（放在函数里：这里不支持顶层 await）：第 43 帖那种说法车里有“发到每一户”，排在个人的信后面；纯个人的事没有。
async function run() {
const turn = async (said: string, picked: string[]) =>
  (await talk(undefined, said, { call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: picked, ok: true, usd: 0, top: "" }) }))!;
const t = await turn(POST_43, ["records"]);
assert.deepEqual(t.offers?.map((o) => o.id).slice(0, 2), ["records", "ask-owners"]);
assert.ok(t.steps.includes("fork:put-it-to-every-home"));
assert.ok(!(await turn(POST_43, ["ask-owners"])).steps.some((s) => s.startsWith("fork:"))); // 车里已经有，不补
const mine = await turn("My HOA fined me $500 for my fence.", ["fine-dispute"]);
assert.ok(!mine.offers?.some((o) => o.id === "ask-owners" || o.id === "petition"));
// 点了“开始”记一次。
const title = ALL_FEATURES.find((f) => f.id === "ask-owners")!.title;
const pressed = (await talk(t.state, `Yes, please: ${title}`, { call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: [], ok: true, usd: 0, top: "" }) }))!;
assert.ok(pressed.steps.includes("forkstart:put-it-to-every-home"));
console.log("every-home ok");
}
run();
