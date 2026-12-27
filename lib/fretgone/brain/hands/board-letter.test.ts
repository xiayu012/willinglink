import assert from "node:assert/strict";
import { boardLetter, repairFacts } from "@/lib/fretgone/emergency/board-letter";
import { run } from "./board-letter";

const said = "A pipe burst at Pinecrest Condominiums in Tucson. Our plumber is Harbor Plumbing. I want a repair cap of $2,500 per incident. My name is Samuel Okafor.";
assert.deepEqual(repairFacts(said), { community: "Pinecrest Condominiums", company: "Harbor Plumbing", cap: "2500" });
assert.deepEqual(repairFacts("The HOA fined me $500 and our Electric bill is high."), {});

const got = run({ community: "Maple Court", company: "Harbor Plumbing", limit: "$2,500", their_name: "Samuel Okafor" }, said);
assert.equal(got.subject, "Emergency repair plan — Pinecrest Condominiums");
assert.match(String(got.letter), /dispatches Harbor Plumbing right away/);
assert.match(String(got.letter), /\$2,500 per repair/);
assert.match(String(got.letter), /Samuel Okafor$/);
assert.doesNotMatch(String(got.letter), /Maple|board\/plan/);
// 没说过的上限、公司不填。
const bare = String(run({ company: "Acme Plumbing", limit: "900" }, "We have no manager.").letter);
assert.match(bare, /dispatches our repair company/);
assert.doesNotMatch(bare, /900|Acme/);
assert.match(boardLetter({}, "abc12345"), /fretgone\.com\/board\/plan\/abc12345/);
console.log("board letter tests passed");
