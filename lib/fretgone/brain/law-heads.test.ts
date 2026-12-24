import assert from "node:assert/strict";
import { headWords, unmentioned } from "./law-search";

// 2026-12-24 线上罢免：读法没提 §22.211，回话说“没有这条法”。
assert.deepEqual(headWords("How can homeowners remove board directors in a Texas association?"), ["remove", "board", "directors"]);
const p = [{ text: "Sec. 22.211. REMOVAL OF DIRECTOR. (a) A director may be removed.", head: true }, { text: "Sec. 209.014. MANDATORY ELECTION.", head: true }, { text: "Sec. 1.001. OTHER." }];
assert.deepEqual(unmentioned(p, "Under §209.014 you may force an election."), [p[0].text]);
assert.deepEqual(unmentioned(p, "See 22.211 and 209.014."), []);
console.log("law heads ok");
