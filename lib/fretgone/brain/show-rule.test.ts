import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { needsTheRule } from "./show-rule";

// 帖子库里“起点是凭什么”那一类（改写）。
for (const [said, add] of [
  ["Today we got a letter from our HOA saying our removable window fans are a violation.", "violation-response"],
  ["I received a violation notice from the HOA about my lawn.", "violation-response"],
  ["Our HOA says we are in violation because of a missing tree we never had.", "violation-response"],
  ["My HOA fined me $500 for my fence.", "fine-dispute"],
  ["I was fined by the condo board with no hearing.", "fine-dispute"],
  ["The HOA charged us every time the tree branches hung over the neighbor's yard.", "account-dispute"],
  ["收到小区协会的违规通知，说我的车不能停门口。", "violation-response"],
  ["协会罚了我 200 块。", "fine-dispute"],
] as const) assert.equal(needsTheRule(said)?.add, add, said);

for (const said of [
  "Can my HOA fine me if I put up a shed?",
  "I haven't received a fine yet but the HOA keeps emailing.",
  "I'm on the board and we fined an owner last week. What now?",
  "My neighbor got a violation letter from the HOA.",
  "I got a parking fine from the city.",
  "I'm a tenant and the HOA fined me.",
  "I want to see the HOA's financial records.",
]) assert.equal(needsTheRule(said), null, said);

for (const id of ["fine-dispute", "account-dispute", "violation-response", "records"]) assert.ok(ALL_FEATURES.some((f) => f.id === id), id);
console.log("show-rule ok");
