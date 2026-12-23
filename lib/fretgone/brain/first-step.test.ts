import assert from "node:assert/strict";
import { MANIFEST_BY_ID } from "@/lib/fretgone/features/defs";
import { needsPresuitOffer, PRESUIT_ID } from "./first-step";

const yes = [
  "I'm in Florida and our HOA keeps denying my patio cover. I want to sue them.",
  "Tampa, FL. The board ignores me for two years, should I take them to court?",
  "California condo, thinking of filing a lawsuit over the rule against my satellite dish",
  "We are the board of an HOA in Indiana and want to take the owner to court over the shed",
  "Wisconsin condo association, I am going to file a lawsuit",
  "我住佛罗里达 Florida，协会一直不批我的后院，我想起诉协会",
  "Florida HOA mailed me a Statutory Offer to Participate in Presuit Mediation, what now?",
];
const no = [
  "I want to sue the HOA", // 不知道州
  "Texas HOA, I want to sue them", // 这个州没有
  "Wisconsin HOA, single family home, I want to sue them", // 威斯康星只管公寓
  "Florida HOA sued me last week, I want to sue them back", // 已经被告
  "Florida HOA is foreclosing on my home, can I sue them?", // 欠款不归它
  "Florida, how do I ask the board for a new gate code?",
  "I want to sue my contractor in Florida",
];
for (const x of yes) assert.equal(needsPresuitOffer(x), true, x);
for (const x of no) assert.equal(needsPresuitOffer(x), false, x);
assert.equal(needsPresuitOffer("I want to sue the HOA", ["Florida"]), true);
assert.ok(MANIFEST_BY_ID[PRESUIT_ID]);
console.log("first step ok");
