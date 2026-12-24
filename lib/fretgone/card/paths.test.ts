// 跑法：npx tsx lib/fretgone/card/paths.test.ts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { checkCard } from "./card";
import { FORKS, forksFor } from "./forks";
import { nextStep, PATHS, pathFor } from "./paths";

const features = new Set(ALL_FEATURES.map((f) => f.id));
for (const p of PATHS) {
  assert.ok(FORKS.some((f) => f.id === p.fork), `${p.fork}: no such fork`);
  const order = p.steps.map((s) => s.id);
  assert.equal(new Set(order).size, order.length, `${p.fork}: a step id twice`);
  p.steps.forEach((s, i) => {
    for (const w of s.wheels) assert.ok(existsSync(new URL(`../../../workers/gmail/${w}.mjs`, import.meta.url)), `${s.id}: no wheel ${w}`);
    for (const f of s.features) assert.ok(features.has(f), `${s.id}: no feature ${f}`);
    // 只往后走：不会绕圈，也不会指向没有的步。
    for (const to of [s.done, s.ignored]) if (to) assert.ok(order.indexOf(to) > i, `${p.fork}/${s.id}: ${to} is not a later step`);
  });
}

const card = checkCard({
  who: "owner", other: "board", decides: "all_owners", direction: "we_decide_together", matter: "special_assessment_or_reserves",
  stage: "nothing_sent", clock: "none", state: "unknown", housing: "condo", money: "large", has: ["none"], together: "many_owners",
}).card!;
assert.deepEqual(forksFor(card).map((f) => f.id), ["put-it-to-every-home", "others-have-it-too"]);
const every = pathFor("put-it-to-every-home")!;
assert.equal(every.start(card), "ask-every-home");
assert.equal(nextStep(every, "ask-every-home", "done")?.id, "take-back");
assert.equal(nextStep(every, "take-back", "ignored")?.id, "call-meeting");
assert.equal(nextStep(every, "take-back", "done"), null);
const together = pathFor("others-have-it-too")!;
assert.equal(together.start(card), "ask-neighbors");
assert.equal(together.start({ ...card, also: ["neighbor"] }), "each-side-claims");
assert.throws(() => nextStep(every, "nope", "done"));
const rule = pathFor("show-me-the-rule")!;
assert.equal(rule.start(card), "ask-for-the-rule");
assert.equal(rule.start({ ...card, matter: "parking_or_towing" }), "take-photos");
const ask = pathFor("ask-the-board")!;
assert.equal(ask.start(card), "ask-in-writing");
assert.equal(ask.start({ ...card, matter: "repair_or_maintenance_responsibility" }), "take-photos");
assert.equal(nextStep(ask, "take-photos", "done")?.id, "ask-in-writing");
assert.equal(nextStep(ask, "outside", "ignored")?.id, "court");
assert.equal(rule.start({ ...card, stage: "refused" }), "chase");
assert.equal(nextStep(rule, "ask-for-the-rule", "ignored")?.id, "chase");
assert.equal(nextStep(rule, "chase", "ignored")?.id, "outside");
console.log("paths ok");
