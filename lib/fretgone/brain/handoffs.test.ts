import assert from "node:assert/strict";
import { signHandoffs } from "./handoffs";
import { has } from "./signs-fake";

const all = () => true;
assert.deepEqual(signHandoffs(has("fined", "no_reply", "hazard"), "I own a home in an HOA.", [], all), ["report-hazard", "fine-dispute", "idr"]);
assert.deepEqual(signHandoffs(has("fined"), "I'm a tenant and the HOA fined me.", [], all), []);
assert.deepEqual(signHandoffs(has("fined"), "The HOA fined me.", [], (id) => id !== "fine-dispute"), ["violation-response"]);
// 问能不能：别的什么都没有时才放。
assert.deepEqual(signHandoffs(has("is_it_allowed"), "Can they do that?", [], all), ["written-answer"]);
assert.deepEqual(signHandoffs(has("is_it_allowed", "empty_seats"), "Can they do that?", [], all), ["board-seats"]);
console.log("ok: handoffs");
