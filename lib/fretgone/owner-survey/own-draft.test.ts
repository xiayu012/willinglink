import assert from "node:assert/strict";
import { ownSurveyHref, surveyQuestion } from "./own-draft";
import { caseFromKey, everyHomeKey } from "@/workers/gmail/every-home-link.mjs";

process.env.FRETGONE_MATTER_SECRET = "test-secret";
async function main() {
  assert.equal(caseFromKey(everyHomeKey("OL:0123456789abcdef")), "OL:0123456789abcdef");
  delete process.env.POSTGRES_URL;
  assert.equal(await ownSurveyHref("Snow removal fee"), "");
  assert.equal(await ownSurveyHref("A written request"), "");
  assert.equal(
    surveyQuestion("Request for the reason the pool closed and a plan to reopen it. Answer requested by January 8, 2027", "Dear Board of Directors,\n\nx"),
    "Do you support sending this request to the board: “Request for the reason the pool closed and a plan to reopen it”?",
  );
  assert.equal(surveyQuestion("Gate repair — please reply by March 3", "Dear Property Manager,\nx"), "Do you support sending this request to the Property Manager: “Gate repair”?");
  assert.equal(surveyQuestion("Gate repair", "Dear Ms. Lee,\nx"), "Do you support sending this request to Ms. Lee: “Gate repair”?");
  assert.equal(surveyQuestion("Gate repair", "Dear [Name],\nx"), "Do you support sending this request: “Gate repair”?");
  assert.equal(surveyQuestion("Gate repair", "To the Board:\nx"), "Do you support sending this request to the board: “Gate repair”?");
  console.log("own-draft ok");
}
main();
