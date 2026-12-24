import assert from "node:assert/strict";
import { onlyHis, misapplied, leftOut } from "@/lib/fretgone/brain/applies";
import { otherHasLawyer, quorumKept } from "@/lib/fretgone/features/home-kind";
import { shelve } from "@/lib/fretgone/card/shelve";
const said = "Florida HOA board will screen buyers without a vote. Needs 75% approval of members quorum.";
const reply = "Your letter is ready on your screen. Send it by certified mail with a return receipt, since that starts Florida's 30-day clock for the board to answer.";
assert.equal(onlyHis(reply, said), `Your letter is ready on your screen.\n\n${leftOut(false)}`);
assert.equal(onlyHis(reply, "I own a condo in Florida."), reply);
assert.ok(misapplied("Under §718.112 they must answer.", "my single family home in Florida"));
assert.ok(!misapplied("Under §720.305 they must give notice.", "my single family home in Florida"));
assert.ok(!misapplied("If it is a condominium, §718.112 applies.", "Florida HOA"));
assert.ok(otherHasLawyer("We got a letter from the homeowner's attorney last week."));
assert.ok(!otherHasLawyer("The HOA's attorney sent me a letter."));
assert.equal(quorumKept("The Declaration requires 75% of members to amend it.", said), "The Declaration requires 75% of a members’ quorum to amend it.");
assert.deepEqual(shelve(["records", "photo-log", "inspection", "board-manager"], [], [], [], ["board-manager"]).shown.slice(0, 2), ["records", "board-manager"]);
assert.ok(shelve(["a", "b", "c", "board-manager"], ["a", "b", "c"], [], [], ["board-manager"]).shown.includes("board-manager"));
console.log("applies ok");
assert.ok(misapplied("Florida condo law makes an amendment count only when it is recorded.", "single family homes in Florida"));
assert.ok(!misapplied("Florida condo law says so.", "our condo association in Florida"));

// 删一句不留半截话（2026-12-24 二十帖 1irklhx）。
const two = "Townhouse HOA in Massachusetts, just two units, the other owner will not pay for plowing.";
const chat = [
  "Massachusetts condo law makes every owner pay a share. Living elsewhere doesn't get him out of it. Section 7 says an owner can't avoid them by leaving the unit. The one exception is a commercial condo. I'd confirm that with a lawyer.",
  "There is a catch. The law says the association can go after him.",
  "Keep every plowing invoice. Pay the contractor yourself so your cars can get out.",
  "---",
  "Dear neighbor,",
  "This winter I have paid the plow driver.",
  "Massachusetts condo law requires your share. It also says an owner cannot avoid it by renting out his unit (§7). If I don't hear from you, I will go to small claims court.",
  "Sincerely,",
].join("\n\n");
assert.equal(onlyHis(chat, two), [
  "Keep every plowing invoice. Pay the contractor yourself so your cars can get out.",
  "---",
  "Dear neighbor,",
  "This winter I have paid the plow driver.",
  "If I don't hear from you, I will go to small claims court.",
  "Sincerely,",
  leftOut(false),
].join("\n\n"));
assert.equal(onlyHis(onlyHis(chat, two), two), onlyHis(chat, two));
assert.equal(onlyHis(chat, "I own a condo in Massachusetts."), chat);
console.log("applies fragments ok");
