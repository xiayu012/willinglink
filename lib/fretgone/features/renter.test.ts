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

// 业主那封带上他说过的事实；报修另给房东一封；投诉董事不引业主的权利。
const vote = get("rules-vote");
assert.ok(vote.letter({ ...vote.defaults, ...facts, renter: true, rule: "no grills on balconies" }).includes("- The rule: no grills on balconies"));
const fix = get("repair");
const note = fix.second!({ ...fix.defaults, ...facts, renter: true, problem: "a leaking roof" })!;
assert.ok(note.body.startsWith("To my landlord") && note.body.includes("a leaking roof") && !note.body.includes("§"));
const conduct = get("board-conduct");
const c = conduct.letter({ ...conduct.defaults, ...facts, renter: true, kind: "threat" });
assert.ok(!/§|special meeting|certified/.test(c) && c.includes("owner of my home"));

// 开支那封：租客只请求公开讨论，不要求暂停、不问条款、不引联署法条。
const spend = get("expense-discussion");
const asked = { ...spend.defaults, ...facts, renter: true, expense: "a marble sign, about $10,000" };
const s = spend.letter(asked);
assert.ok(s.includes(RENTER.who) && s.includes("Could the board please") && !/§|20 percent|deposit|contract|provision|other owners/i.test(s), s);
assert.equal(spend.second!(asked), null);
assert.deepEqual(spend.joint!(asked), []);

console.log("renter ok");
