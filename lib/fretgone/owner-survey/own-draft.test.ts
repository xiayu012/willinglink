import assert from "node:assert/strict";
import { ownSurveyHref } from "./own-draft";
import { caseFromKey, everyHomeKey } from "@/workers/gmail/every-home-link.mjs";

process.env.FRETGONE_MATTER_SECRET = "test-secret";
async function main() {
  assert.equal(caseFromKey(everyHomeKey("OL:0123456789abcdef")), "OL:0123456789abcdef");
  delete process.env.POSTGRES_URL;
  assert.equal(await ownSurveyHref("Snow removal fee"), "");
  assert.equal(await ownSurveyHref("A written request"), "");
  console.log("own-draft ok");
}
main();
