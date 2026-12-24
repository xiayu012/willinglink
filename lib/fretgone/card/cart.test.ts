// 跑法：npx tsx lib/fretgone/card/cart.test.ts
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { CARD_CELLS, checkCard } from "./card";
import { cartFor } from "./cart";
import { CARD_SCHEMA, cartFromFill, fillCard } from "./fill";

const base = {
  who: "owner", other: "board", decides: "board", direction: "i_demand_of_them", matter: "repair_or_maintenance_responsibility",
  stage: "asked_no_answer", clock: "none", state: "unknown", housing: "condo", money: "small", has: ["none"], together: "alone",
};
const card = checkCard(base).card!;
const cart = cartFor(card);
assert.ok(cart.now.includes("repair") && cart.now.includes("photo-log"), cart.now.join());
assert.ok(cart.now.length + cart.later.length <= 3, "at most three");
assert.ok(cartFor({ ...card, also: ["neighbor"] }).now.includes("neighbor-leak"));
assert.ok(cartFor({ ...card, matter: "parking_or_towing" }).now.includes("photo-log"));
assert.ok(cartFor({ ...card, who: "tenant" }).now.includes("third-party-note"));
assert.ok(!cartFor(card).now.includes("third-party-note"));

// 每个格子、每个选项凑出来的卡：放进车里的都是真功能，一样不重两遍。
const known = new Set(ALL_FEATURES.map((f) => f.id));
for (const [cell, values] of Object.entries(CARD_CELLS)) for (const v of values) for (const matter of CARD_CELLS.matter) {
  const got = cartFor({ ...card, matter, [cell]: v, also: ["neighbor", "vendor", "insurer", "government"] });
  const all = [...got.now, ...got.later];
  assert.equal(new Set(all).size, all.length);
  assert.ok(all.length <= 3, `${cell}=${v}: ${all.join()}`);
  for (const id of all) assert.ok(known.has(id), `${cell}=${v}: no feature ${id}`);
}

assert.deepEqual(Object.keys(CARD_SCHEMA.properties.cards.items.properties).sort(), [...Object.keys(CARD_CELLS), "also", "has", "state"].sort());
assert.ok(!JSON.stringify(CARD_SCHEMA).includes("description"));
const filled = { ...base, occupancy: "unknown", vulnerable: "unknown", membership: "unknown", also: [] };
const got = cartFromFill({ cards: [filled, { ...filled, matter: "parking_or_towing", clock: "danger_now" }] });
assert.ok(got.cards && got.cards[0].matter === "parking_or_towing" && got.now.includes("repair"));
assert.equal(cartFromFill({ cards: [{ ...filled, who: "nobody" }] }).cards, null);
assert.equal(cartFromFill(null).cards, null);
console.log("cart ok");

// 填卡调用：模型读到的只有批的那一句和他本人的话；没说到的填 unknown 归 other，整张不作废；调不通回空车。
(async () => {
  let seen: Parameters<NonNullable<NonNullable<Parameters<typeof fillCard>[1]>["call"]>>[0] | undefined;
  const reply = (args: unknown) => async (a: typeof seen) => { seen = a; return { usd: 0.001, message: { role: "assistant" as const, content: null, tool_calls: [{ id: "c", type: "function" as const, function: { name: "record_matter", arguments: JSON.stringify(args) } }] } }; };
  const some = { ...filled, who: "unknown", decides: "unknown", stage: "unknown", has: ["unknown"], also: ["unknown"] };
  const r = await fillCard(["My roof leaks and the board will not answer."], { call: reply({ cards: [some] }) as never });
  assert.ok(r.cards);
  assert.equal(r.cards[0].decides, "other");
  assert.equal(r.cards[0].who, "owner");
  assert.deepEqual(r.cards[0].has, ["none"]);
  assert.ok(r.now.length >= 1 && r.now.length <= 3);
  assert.equal(seen!.system, "");
  assert.equal(seen!.note, "");
  assert.equal((seen!.tools[0] as { function: { description: string } }).function.description, "Record the facts of this person's matter in the fixed slots. Fill only what they have said. Use unknown for anything they have not said.");
  assert.ok(!JSON.stringify(seen!.tools).includes('"description":"', JSON.stringify(seen!.tools).indexOf('"parameters"')));
  assert.equal((await fillCard(["hi"], { call: (async () => null) as never })).cards, null);
  console.log("ok: card fill call");
})();
