import assert from "node:assert/strict";
import { gotSections } from "./law-search";

// scripts/law-fill.mjs 切长条文时，后面几段用这个开头；步骤记录里要认得出条号。
assert.deepEqual(gotSections([{ text: "[§ 3604, continued]\nmore text" }]), "3604*");
assert.deepEqual(gotSections([{ text: "[§ 1085/30, continued]\nmore text" }]), "1085/30*");
assert.deepEqual(gotSections([{ text: "§ 3604. Discrimination in the sale or rental of housing" }]), "3604*");
assert.deepEqual(gotSections([{ text: "see [§ 3604, continued] above" }]), "");
console.log("law-continued ok");
