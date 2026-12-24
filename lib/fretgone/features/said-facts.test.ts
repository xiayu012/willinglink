import assert from "node:assert/strict";
import { approvalSaid, closingSaid, reachedSaid, paidSaid, askedSaid, evidenceSaid, collectorSaid } from "./said-facts";
import { MANIFESTS } from "./defs";

assert.equal(paidSaid("I paid $300 on May 2, but they still show it."), "$300 on May 2");
assert.equal(paidSaid("We already paid the $1,200 fine on 3/4/2026."), "$1,200 on 3/4/2026");
assert.equal(paidSaid("I've paid them $75 on June 10th, 2026"), "$75 on June 10th, 2026");
for (const no of ["I never paid $300 on May 2", "I have not paid the $300 due on May 2", "My neighbor paid $300 on May 2", "They say I paid $300 on May 2", "I paid $300 late", "I will have paid $300 by May"]) assert.equal(paidSaid(no), "", no);

for (const id of ["account-dispute", "fine-dispute", "violation-response", "assessment-increase"]) {
  const m = MANIFESTS.find((x) => x.id === id)!;
  const a = { ...m.defaults, state: "Florida", name: "Sam Lee", home: "12 Elm St" };
  const plain = m.letter(a);
  const paid = m.letter({ ...a, paidSaid: "$300 on May 2" });
  assert.ok(paid.includes("I paid $300 on May 2. Please confirm"), id);
  assert.equal(paid.replace(/I paid \$300 on May 2\.[^\n]*\n\n/, ""), plain, `${id}: only that sentence is added`);
}
// 过户日
assert.equal(closingSaid("I am selling my home and closing is on May 2."), "May 2");
assert.equal(closingSaid("We're selling; we close on 6/30/2026"), "6/30/2026");
for (const no of ["I am buying and closing is on May 2", "I am selling my home", "My neighbor is selling, closing on May 2"]) assert.equal(closingSaid(no), "", no);
const extra = (ids: string[], a: Record<string, string>, mark: string) => {
  for (const id of ids) {
    const m = MANIFESTS.find((x) => x.id === id)!;
    const base = { ...m.defaults, state: "Florida", name: "Sam Lee", home: "12 Elm St" };
    const got = m.letter({ ...base, ...a });
    assert.ok(got.includes(mark), id);
    assert.equal(got.replace(new RegExp(`${mark}[^\\n]*\\n\\n`), ""), m.letter(base), `${id}: only that sentence is added`);
  }
};
extra(["fine-dispute", "records", "assessment-increase", "repair"], { closingSaid: "May 2" }, "I am selling this home");
// 通知怎么到的
assert.equal(reachedSaid("The violation notice was taped to my door."), "it was taped to my door");
assert.equal(reachedSaid("They texted me the warning yesterday"), "by text message");
assert.equal(reachedSaid("The notice came by email"), "by email");
for (const no of ["I replied to the notice by email", "They emailed me the minutes", "A flyer was taped to my door"]) assert.equal(reachedSaid(no), "", no);
extra(["fine-dispute", "violation-response"], { reachedSaid: "it was taped to my door" }, "This is how it reached me");
// 手里有批准
assert.equal(approvalSaid("The board approved it last year, now they fined me"), "yes");
assert.equal(approvalSaid("I have written approval for the fence"), "yes");
for (const no of ["I never got written approval", "The board has not approved it", "The fine was approved at the meeting", "I need written approval"]) assert.equal(approvalSaid(no), "", no);
extra(["fine-dispute"], { approvalSaid: "yes" }, "I have an approval for this");
assert.equal(askedSaid("I emailed the board on March 3 and they never replied."), "March 3");
for (const no of ["I emailed the board on March 3", "They never replied", "My neighbor emailed them on March 3, no answer"]) assert.equal(askedSaid(no), "", no);
extra(["account-dispute", "assessment-increase", "rules-vote", "exception-request", "fine-dispute"], { askedSaid: "March 3" }, "I asked about this before");
assert.equal(evidenceSaid("I have dated photos of the leak"), "photos");
for (const no of ["I have no photos", "They have pictures", "Do I need photos?"]) assert.equal(evidenceSaid(no), "", no);
extra(["violation-response", "fine-dispute", "repair", "account-dispute"], { evidenceSaid: "photos" }, "I have photos and can send copies");
assert.equal(collectorSaid("They sent my account to a collection agency"), "A collection agency");
for (const no of ["They are going to send it to collections", "They threaten to have it sent to a lawyer"]) assert.equal(collectorSaid(no), "", no);
extra(["fine-dispute"], { collectorSaid: "A collection agency" }, "A collection agency has contacted me");
console.log("said-facts ok");
