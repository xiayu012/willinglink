import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { talk } from "./brain";
import { needsEveryHome } from "./every-home";
import { has, seen } from "./signs-fake";

// 第 43 帖那种（r/HOA 15xszmo，改写）：500 多户要投票追认没登记的章程。
const POST_43 = "I live in an HOA in upstate New York, 500+ townhouses. The board suddenly sent out a letter: WE NEED TO VOTE, PLEASE VOTE 'YES' to approve the 1988 governing documents, because the bank won't give a loan for the roofs. Does my HOA even exist?";
assert.equal(needsEveryHome(has("owners_not_asked"), POST_43)?.fork, "put-it-to-every-home");
assert.equal(needsEveryHome(has("collecting_votes", "owners_not_asked"), "x")?.add, "petition");
assert.equal(needsEveryHome(has("watch_count"), "x")?.add, "who-handles");
assert.equal(needsEveryHome(has("others_too"), "x")?.fork, "others-have-it-too");
assert.equal(needsEveryHome(has("others_too"), "I'm a tenant and several of us got the same HOA fine."), null);
assert.equal(needsEveryHome(has(), POST_43), null);

for (const said of [POST_43, "We keep missing quorum at our HOA election.", "Several of us in the condo got the same letter."]) {
  const e = needsEveryHome(has(said === POST_43 ? "owners_not_asked" : said.startsWith("We keep") ? "collecting_votes" : "others_too"), said)!;
  for (const id of [e.add, ...e.has]) assert.ok(ALL_FEATURES.some((f) => f.id === id), id);
}

// 整个一轮演到车里（放在函数里：这里不支持顶层 await）：第 43 帖那种说法车里有“发到每一户”，排在个人的信后面；纯个人的事没有。
async function run() {
const turn = async (said: string, picked: string[]) =>
  (await talk(undefined, said, { signs: said === POST_43 ? seen("owners_not_asked") : seen("fined"), call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: picked, ok: true, usd: 0, top: "" }) }))!;
const t = await turn(POST_43, ["records"]);
assert.deepEqual(t.offers?.map((o) => o.id).slice(0, 2), ["records", "ask-owners"]);
assert.ok(t.steps.includes("fork:put-it-to-every-home"));
assert.ok(!(await turn(POST_43, ["ask-owners"])).steps.some((s) => s.startsWith("fork:"))); // 车里已经有，不补
const mine = await turn("My HOA fined me $500 for my fence.", ["fine-dispute"]);
assert.ok(!mine.offers?.some((o) => o.id === "ask-owners" || o.id === "petition"));
// 点了“开始”记一次。
const title = ALL_FEATURES.find((f) => f.id === "ask-owners")!.title;
const pressed = (await talk(t.state, `Yes, please: ${title}`, { signs: seen("owners_not_asked"), call: async () => ({ usd: 0, message: { role: "assistant", content: "Ok." } }), pick: async () => ({ ids: [], ok: true, usd: 0, top: "" }) }))!;
assert.ok(pressed.steps.includes("forkstart:put-it-to-every-home"));
console.log("every-home ok");
}
run();
