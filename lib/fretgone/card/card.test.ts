// 跑法：npx tsx lib/fretgone/card/card.test.ts
import assert from "node:assert/strict";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { CARD_STATES, checkCard, checkCards, otherCells } from "./card";

const good = {
  who: "owner", other: "board", decides: "board", direction: "they_demand_of_me", matter: "rules_fines_or_selective_enforcement",
  stage: "formal_notice_received", clock: "their_deadline_on_me", state: "tx", housing: "planned_community", money: "small",
  has: ["written_notice", "photos", "photos"], together: "alone",
};

const ok = checkCard(good);
assert.ok(ok.card);
assert.equal(ok.card.state, "TX");
assert.deepEqual(ok.card.has, ["written_notice", "photos"]);
assert.equal(checkCard({ ...good, state: "Unknown" }).card?.state, "unknown");
assert.equal(new Set(CARD_STATES).size, 56);
assert.equal(MEETING_STATES.length, CARD_STATES.length, "the card must know every place the letters know");

const bad = (patch: object, re: RegExp) => {
  const r = checkCard({ ...good, ...patch });
  assert.equal(r.card, null);
  assert.equal(r.problems.length, 1, r.problems.join("; "));
  assert.match(r.problems[0], re);
};
bad({ who: undefined }, /^who: missing/);
bad({ who: "landlord" }, /^who: "landlord"/);
bad({ state: "Texas" }, /^state: /);
bad({ has: [] }, /^has: /);
bad({ has: "photos" }, /^has: /);
bad({ has: ["none", "photos"] }, /^has: none/);
bad({ has: ["a letter"] }, /^has: "a letter"/);
bad({ mood: "angry" }, /^mood: no such cell/);
for (const x of [null, [], "card", 3]) assert.equal(checkCard(x).card, null);
// 所有毛病一次说完，不是改一个报一个。
assert.ok(checkCard({}).problems.length >= 12);

const odd = checkCard({ ...good, matter: "other", has: ["other"] });
assert.ok(odd.card);
assert.deepEqual(otherCells(odd.card), ["matter", "has"]);
// 第二版：旧卡不写新格子也收，记 unknown、also 空；写了就照样校验。
assert.equal(ok.card.occupancy, "unknown");
assert.deepEqual(ok.card.also, []);
assert.deepEqual(checkCard({ ...good, also: ["neighbor", "board", "neighbor"] }).card?.also, ["neighbor"]);
assert.equal(checkCard({ ...good, who: "family_helper", occupancy: "rented_out" }).card?.occupancy, "rented_out");
bad({ occupancy: "airbnb" }, /^occupancy: "airbnb"/);
bad({ also: "neighbor" }, /^also: expected a list/);
bad({ also: ["cousin"] }, /^also: "cousin"/);
// 一帖几件事：最急的排前面，有一张错就整批不收。
assert.deepEqual(checkCards([{ ...good, clock: "none" }, { ...good, clock: "danger_now" }, good]).cards?.map((c) => c.clock), ["danger_now", "their_deadline_on_me", "none"]);
assert.match(checkCards([good, { ...good, who: "x" }]).problems[0], /^card 2: who/);
assert.equal(checkCards([]).cards, null);
console.log("card ok");
