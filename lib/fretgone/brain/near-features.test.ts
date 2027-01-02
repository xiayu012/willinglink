import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { cartSaid, honest } from "./claimed";
import { meantInCart, nearFeatures } from "./near-features";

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
// 线上真说过的“放进购物车了”。读过哪个就是哪个；没读过按名字认；认不出不猜。
assert.equal(meantInCart("I've put a letter in your cart that gets him to choose one of four answers by a date.", ["shared-bill", "no-such-thing"]), "shared-bill");
assert.equal(meantInCart("I've put a hazard report in your cart.", []), "report-hazard");
assert.equal(meantInCart("I put the assistance-animal request tool in your cart.", []), "change-request");
assert.equal(meantInCart("I've put a finished letter in your cart.", []), undefined);
const says = "I've put a hazard report in your cart. It goes to the local office.";
assert.deepEqual(cartSaid(says), ["I've put a hazard report in your cart."]);
const card = [{ id: "report-hazard", title: "Report a hazard", what: "x" }] as never;
assert.equal(honest(says, card, [], false, true, [], undefined, new Set(cartSaid(says))), says);
assert.ok(!honest(says, [], [], false, true).includes("in your cart"), "没放就不许说放了");
console.log("near-features ok");
// 工具说明改口后它可能这样说。
assert.deepEqual(cartSaid("I've put a hazard report under this answer."), ["I've put a hazard report under this answer."]);
assert.equal(meantInCart("I've put a hazard report under your answer.", []), "report-hazard");
assert.equal(meantInCart("I've put a finished letter under this answer.", []), undefined);
console.log("near-features ok");
