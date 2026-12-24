import assert from "node:assert/strict";
import { MANIFESTS } from "./defs";
import { ASK_OWNER, RENTER, RENTER_LINE } from "@/workers/gmail/situations.mjs";

// 租客用了按业主口气写的功能：要么改写给业主，要么开头说清自己是租客；业主的信一个字不变。
const get = (id: string) => MANIFESTS.find((m) => m.id === id)!;
const facts = { state: "Florida", name: "Sam Lee", home: "12 Elm St" };

for (const id of Object.keys(ASK_OWNER)) {
  const m = get(id);
  assert.ok(m, id);
  const body = m.letter({ ...m.defaults, ...facts, renter: true });
  assert.ok(body.startsWith("To the owner of the home I rent"), id);
  assert.ok(!body.includes("§"), `${id}: no law is claimed on a renter's behalf`);
  assert.ok(!m.letter({ ...m.defaults, ...facts }).includes(RENTER.who), id);
}
for (const id of RENTER_LINE) {
  const m = get(id);
  const own = m.letter({ ...m.defaults, ...facts });
  const rented = m.letter({ ...m.defaults, ...facts, renter: true });
  assert.ok(!own.includes(RENTER.who), id);
  assert.ok(rented.includes(`\n\n${RENTER.who}\n\n`), id);
}
// 残疾相关的申请，租客自己就能提。
const change = get("change-request");
const ramp = change.letter({ ...change.defaults, ...facts, renter: true, disability: true });
assert.ok(ramp.startsWith("To the Board") && ramp.includes(RENTER.who));

console.log("renter ok");
