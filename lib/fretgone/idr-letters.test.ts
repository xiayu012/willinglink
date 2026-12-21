import assert from "node:assert/strict";
import { DISPUTE_BLANK, disputeLetter } from "./idr-letters";

// §5935(a)(1)-(3)：缺一样就不是有效的 Request for Resolution
const ca = disputeLetter("adr", "California", "California Civil Code §§5925–5965");
assert.ok(ca.includes(DISPUTE_BLANK));
assert.match(ca, /requesting Alternative Dispute Resolution/);
assert.match(ca, /required to respond within 30 days of receipt, or the request will be deemed rejected/);
assert.doesNotMatch(ca, /14 days/);
const idr = disputeLetter("idr", "California", "California Civil Code §5910");
assert.match(idr, /may not refuse to meet and confer/);
// 加州的规定不能写进别的州
for (const s of ["Delaware", "Texas", "Washington", "Hawaii", "New Jersey", "Colorado"]) assert.doesNotMatch(disputeLetter("adr", s, "x"), /59\d\d|deemed rejected/, s);
assert.match(disputeLetter("adr", "Colorado", "x"), /written policy/);
// 不自称业主的代理，也不让董事会改跟我们联系
for (const mode of ["idr", "adr"] as const) {
  const letter = disputeLetter(mode, "California", "x");
  assert.doesNotMatch(letter, /WillingLink|FretGone|on my behalf|engaged/i);
  assert.match(letter, /reply to me, using Reply All/);
}
console.log("idr letters ok");
