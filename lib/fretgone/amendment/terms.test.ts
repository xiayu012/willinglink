import assert from "node:assert/strict";
import { TERMS, withTerms } from "./terms";

assert.equal(withTerms(" Allow privacy fences. ", []), "Allow privacy fences.");
assert.equal(withTerms("Allow privacy fences.", ["nope"]), "Allow privacy fences.");
const two = withTerms("Allow privacy fences.", ["gap", "keep"]);
assert.equal(two, `Allow privacy fences.\n\nHow this change applies:\n1. ${TERMS.keep}\n2. ${TERMS.gap}`);
// 送两次不会重复加
assert.equal(withTerms(two, ["gap", "keep"]), two);
assert.ok(withTerms("x".repeat(6500), Object.keys(TERMS)).length < 8000);
console.log("amendment terms ok");
