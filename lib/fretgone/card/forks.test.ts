// 跑法：npx tsx lib/fretgone/card/forks.test.ts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { checkCard } from "./card";
import { FORKS, forksFor } from "./forks";

const known = new Set(ALL_FEATURES.map((f) => f.id));
for (const f of FORKS) {
  for (const id of f.features) assert.ok(known.has(id), `${f.id}: no feature ${id}`);
  for (const t of f.laws) assert.ok(existsSync(new URL(`../../../workers/gmail/law-sweeps/${t}.mjs`, import.meta.url)), `${f.id}: no law topic ${t}`);
}
assert.deepEqual(FORKS.map((f) => f.posts), [...FORKS.map((f) => f.posts)].sort((a, b) => b - a), "biggest fork first");

const base = {
  who: "owner", other: "board", decides: "board", direction: "they_demand_of_me", matter: "rules_fines_or_selective_enforcement",
  stage: "formal_notice_received", clock: "none", state: "unknown", housing: "unknown", money: "none", has: ["none"], together: "alone",
};
const at = (patch: object) => forksFor(checkCard({ ...base, ...patch }).card!).map((f) => f.id);
assert.deepEqual(at({}), ["show-me-the-rule"]);
assert.deepEqual(at({ who: "family_helper", stage: "refused", together: "many_owners" }), ["show-me-the-rule", "others-have-it-too", "they-did-not-answer"]);
assert.deepEqual(at({ who: "board_member", other: "all_owners", direction: "we_decide_together", decides: "all_owners", matter: "special_assessment_or_reserves", stage: "nothing_sent" }), ["board-writes-it-down", "put-it-to-every-home"]);
assert.deepEqual(at({ direction: "i_want_to_know", stage: "nothing_sent" }), ["ask-the-board"]);
assert.deepEqual(at({ direction: "i_want_to_know", other: "neighbor", stage: "nothing_sent" }), []);
console.log("forks ok");
