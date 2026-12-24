// 跑法：npx tsx lib/fretgone/brain/ask-rule.test.ts
import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { needsAnswer } from "./ask-rule";
import { has } from "./signs-fake";

assert.equal(needsAnswer(has("is_it_allowed"), "Can my HOA really make me repaint my front door?")?.add, "written-answer");
assert.equal(needsAnswer(has("is_it_allowed"), "I'm a tenant. Can the HOA make me move my car?"), null);
assert.equal(needsAnswer(has(), "Can my HOA make me repaint?"), null);

assert.ok(ALL_FEATURES.some((f) => f.id === "written-answer"));
console.log("ask-rule ok");
