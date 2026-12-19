import assert from "node:assert/strict";
import { buildCertifiedRequest, quoteCertified, sendCertified, type CertifiedLetter } from "./certified";

const l: CertifiedLetter = {
  from: { name: "Ana Ruiz", line1: "4 Elm Ct", city: "Tampa", state: "FL", zip: "33601" },
  to: { name: "Pine HOA", line1: "1 Main St", city: "Tampa", state: "FL", zip: "33602" },
  text: "Dear Board,\nA <b> notice.",
};

async function main() {
  assert.equal(quoteCertified(), 10.93);
  assert.equal(quoteCertified(false), 8.02);
  const a = buildCertifiedRequest(l);
  assert.equal(a.body.extra_service, "certified_return_receipt");
  assert.match(a.body.file, /&lt;b&gt;/);
  assert.equal(a.idempotencyKey, buildCertifiedRequest(l).idempotencyKey);
  assert.throws(() => buildCertifiedRequest({ ...l, to: { ...l.to, zip: "12" } }), /ZIP/);
  let sent = 0;
  const fake = (async () => { sent++; return new Response(JSON.stringify({ id: "ltr_1", url: "u" })); }) as unknown as typeof fetch;
  await assert.rejects(sendCertified(l, {}, fake), /not set up/);
  await assert.rejects(sendCertified(l, { LOB_API_KEY: "live_x" }, fake), /Refusing/);
  assert.equal(sent, 0);
  assert.equal((await sendCertified(l, { LOB_API_KEY: "test_x" }, fake)).test, true);
  assert.equal(sent, 1);
  console.log("certified mail tests passed");
}
main();
