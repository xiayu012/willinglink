import assert from "node:assert/strict";
import { boardEmail, formalSteps, invitationEmail, ownerVerifyEmail, petitionText } from "../lib/fretgone/amendment/compose";
import { lawFor, lawSummary, STATE_CODES, thresholds } from "../lib/fretgone/amendment/law";
import { composeGmailMessage } from "../lib/fretgone/gmail-send";

const fl = lawFor("fl");
assert.equal(fl.reviewed, true);
assert.deepEqual(thresholds(fl, 150), { total: 150, specialMeeting: 15, pass: 100 });
assert.deepEqual(thresholds(fl, 7), { total: 7, specialMeeting: 1, pass: 5 });
assert.equal(thresholds(fl, null), null);
assert.equal(STATE_CODES.length, 51); // 50 州 + DC
for (const code of STATE_CODES) {
  const law = lawFor(code);
  assert.ok(lawSummary(law).length > 0, code);
  if (!law.reviewed) assert.deepEqual([law.passFraction, law.specialMeetingFraction], [null, null], `${code}: 未核对的州不得有门槛数字`);
  if (law.reviewed) assert.ok(law.sources.length > 0 && law.procedure.length > 0, `${code}: 核对过的州必须有来源和正式程序`);
  const steps = formalSteps(law, thresholds(law, 20));
  assert.ok(steps.length >= 4, code);
  assert.ok(steps.some((x) => /record/i.test(x)), `${code}: 必须讲到登记`);
}
assert.deepEqual(thresholds(lawFor("CA"), 20), { total: 20, specialMeeting: 1, pass: 11 }); // 过半数=11，5%=1
assert.deepEqual(thresholds(lawFor("CO"), 20), { total: 20, specialMeeting: 4, pass: 11 });
assert.deepEqual(thresholds(lawFor("TX"), 20), { total: 20, specialMeeting: null, pass: 14 });
assert.equal(thresholds(lawFor("NY"), 20)?.pass, null);
assert.match(lawSummary(lawFor("NY"))[0], /did not find a general statute/);

const view = { community: "Palm Court HOA", state: "FL", title: "Allow ductless mini-splits", proposal: "Section 4.2 is amended to permit ductless mini-split systems.", totalUnits: 150, ownerName: "Pat Owner" };
const link = "https://fretgone.com/amendment/abcdefghijklmnopqrst";
const mail = boardEmail(view, link);
assert.match(mail.text, /720\.306\(3\)/);
assert.match(mail.text, /15 of 150 homes/);
assert.match(mail.text, /100 of 150 homes/);
assert.match(mail.text, /underlined/);
assert.ok(mail.text.includes(view.proposal) && mail.text.includes(link));
const ca = boardEmail({ ...view, state: "CA", totalUnits: 20 }, link).text;
assert.match(ca, /secret ballot/);
assert.match(ca, /Civ\. Code 5115/);
assert.match(ca, /11 of 20 homes/);
assert.match(boardEmail({ ...view, state: "CO" }, link).text, /38-33\.3-217/);
assert.match(boardEmail({ ...view, state: "OH", totalUnits: null }, link).text, /R\.C\. ch\. 5312/);
assert.doesNotMatch(boardEmail({ ...view, state: "OH", totalUnits: null }, link).text, /two-thirds/);
const notice = invitationEmail(view, link);
assert.ok(notice.text.includes(view.proposal) && notice.text.includes(link));
assert.doesNotMatch(notice.text, /Dear Board|Pat Owner|one click/);
assert.ok(notice.text.split("\n").length < 14, "转发给业主的通知要短");
assert.match(petitionText({ ...view, state: "CA" }), /Cal\. Corp\. Code 7510\(e\)/);
composeGmailMessage({ to: ["board@example.com"], cc: ["owner@example.com"], ...mail }); // 能编码、无头注入
const verify = ownerVerifyEmail("Palm Court HOA", "https://fretgone.com/amendment/confirm/x#key=y");
assert.match(verify.text, /Nothing has been sent to the Board yet/);
composeGmailMessage({ to: ["owner@example.com"], ...verify });
console.log("amendment selftest ok");
