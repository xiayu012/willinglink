// 跑法：npx tsx lib/fretgone/brain/ask-rule.test.ts
import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { needsAnswer } from "./ask-rule";

for (const said of [
  "Can my HOA really make me repaint my front door?",
  "Is this legal? The board added a new fee without a vote.",
  "Our management company says no sheds. Which rule is that?",
  "协会不让我装充电桩，这合法吗？",
]) assert.equal(needsAnswer(said)?.add, "written-answer", said);

for (const said of [
  "My neighbor's dog barks all night. Is that legal?",
  "I'm a tenant. Can the HOA make me move my car?",
  "The HOA fined me $200.",
  "Can you help me write to the board about the roof?",
]) assert.equal(needsAnswer(said), null, said);

assert.ok(ALL_FEATURES.some((f) => f.id === "written-answer"));
console.log("ask-rule ok");
