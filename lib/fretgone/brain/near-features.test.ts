import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { nearFeatures } from "./near-features";

// 都是 2026-12-24 线上它真猜过的名字。
const ids = (guess: string, said = "") => nearFeatures(guess, said).map((f) => f.id);
assert.equal(ids("gate-access-outage")[0], "access-cutoff");
assert.deepEqual(ids("pet_rule_fine_dispute").slice(0, 2).sort(), ["fine-dispute", "pet-rule"]);
assert.ok(ids("collect-shared-expenses").includes("shared-bill"));
assert.ok(ids("records_request").includes("records"));
assert.equal(ids("remove board members")[0], "petition");
assert.equal(ids("report safety hazard")[0], "report-hazard");
assert.equal(ids("restraining order harassment neighbor")[0], "harassment-order");
// 对不上就不给，不硬凑；只有他说的话对得上也不算。
assert.deepEqual(ids("draft_letter"), []);
assert.deepEqual(ids("mailbox", "the board wants records"), []);
console.log("near-features ok");
