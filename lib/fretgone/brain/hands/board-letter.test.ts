import assert from "node:assert/strict";
import { boardLetter, repairFacts } from "@/lib/fretgone/emergency/board-letter";
import { run } from "./board-letter";

const said = "A pipe burst at Pinecrest Condominiums in Tucson. Our plumber is Harbor Plumbing. I want a repair cap of $2,500 per incident. My name is Samuel Okafor.";
assert.deepEqual(repairFacts(said), { community: "Pinecrest Condominiums", company: "Harbor Plumbing", cap: "2500" });
assert.deepEqual(repairFacts("The HOA fined me $500 and our Electric bill is high."), {});
// 页面上他从自己邮箱发的那封，字还在。
assert.match(boardLetter({}, "abc12345"), /fretgone\.com\/board\/plan\/abc12345/);

// 这只手只给事实，不给写好的信。
const got = run();
assert.equal(got.letter, undefined);
assert.match(JSON.stringify(got), /No director has to be on call[\s\S]*turns nothing on/);
console.log("board letter tests passed");
