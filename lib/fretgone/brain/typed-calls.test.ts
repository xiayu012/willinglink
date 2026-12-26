import assert from "node:assert/strict";
import { typedOffers, unTyped } from "./typed-calls";
import { readGate } from "./cited";

assert.deepEqual(typedOffers("Ask them for the books first.\n\n[offer_feature: records]"), { text: "Ask them for the books first.", ids: ["records"] });
assert.deepEqual(typedOffers('先把账要来。 offer_feature(id="records")').ids, ["records"]);
assert.equal(typedOffers('先把账要来。 offer_feature(id="records")').text, "先把账要来。");
assert.deepEqual(typedOffers("[offer_feature: records, fine-dispute]").ids, ["records", "fine-dispute"]);
assert.deepEqual(typedOffers('[offer_feature: {"id": "records"}]'), { text: "", ids: ["records"] });
assert.deepEqual(typedOffers("We offer features (records) you can use."), { text: "We offer features (records) you can use.", ids: [] });
assert.deepEqual(typedOffers('What is that date?\n\n[Offer: before-you-buy, "Get the HOA\'s answers before you buy"]\n\nSubject: Extension'), { text: "What is that date?\n\nSubject: Extension", ids: ["before-you-buy"] });
assert.deepEqual(typedOffers('[Offer: records, "Get the records"]').ids, ["records"]);
assert.deepEqual(typedOffers("I offer to settle for [Offer: amount].").ids, []);
assert.equal(unTyped('Ok.\n[Offer: before-you-buy, "Title"]\n'), "Ok.\n\n");
assert.equal(unTyped("First line.\n[offer_feature: records]\n"), "First line.\n\n");

let shown = "";
const gate = readGate((p) => { shown += p; }, () => "");
for (const piece of ["Ask for the books. [offer_", "feature: records]"]) gate.push(piece);
gate.flush();
assert.ok(!shown.includes("offer_feature"), shown);
console.log("typed-calls ok");
