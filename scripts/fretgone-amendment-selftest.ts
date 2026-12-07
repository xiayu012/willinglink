import assert from "node:assert/strict";
import { boardEmail, invitationEmail, inviteText, milestoneEmail, ownerVerifyEmail } from "../lib/fretgone/amendment/compose";
import { lawFor, progress, thresholds } from "../lib/fretgone/amendment/law";
import { composeGmailMessage } from "../lib/fretgone/gmail-send";

const fl = lawFor("fl");
assert.equal(fl.supported, true);
assert.deepEqual(thresholds(fl, 150), { total: 150, specialMeeting: 15, pass: 100 });
assert.deepEqual(thresholds(fl, 7), { total: 7, specialMeeting: 1, pass: 5 });
assert.equal(thresholds(fl, null), null);
assert.deepEqual(progress(thresholds(fl, 150), { supporting: 20, notNow: 1, questions: 0, units: 21 }).toSpecialMeeting, 0);
assert.equal(progress(thresholds(fl, 150), { supporting: 20, notNow: 0, questions: 0, units: 20 }).toPass, 80);
const tx = lawFor("TX");
assert.equal(tx.supported, false);
assert.equal(thresholds(tx, 100)?.pass, null);

const view = { community: "Palm Court HOA", state: "FL", title: "Allow ductless mini-splits", proposal: "Section 4.2 is amended to permit ductless mini-split systems.", totalUnits: 150, ownerName: "Pat Owner" };
const link = "https://fretgone.com/amendment/abcdefghijklmnopqrst";
const mail = boardEmail(view, link);
assert.match(mail.text, /720\.306/);
assert.match(mail.text, /15 can call a special meeting, and 100 affirmative votes/);
assert.doesNotMatch(mail.text, /---- Invitation to forward ----/); // 邀请改为单独邮件
assert.match(invitationEmail(view, link).text, /not a vote/);
assert.doesNotMatch(invitationEmail(view, link).text, /Dear Board/);
assert.ok(mail.text.includes(link));
assert.ok(inviteText(view, link).includes(view.proposal));
assert.doesNotMatch(boardEmail({ ...view, state: "TX", totalUnits: null }, link).text, /two-thirds/);
composeGmailMessage({ to: ["board@example.com"], cc: ["owner@example.com"], ...mail }); // 能编码、无头注入
const verify = ownerVerifyEmail("Palm Court HOA", "https://fretgone.com/amendment/confirm/x#key=y");
assert.match(verify.text, /Nothing has been sent to the Board yet/);
composeGmailMessage({ to: ["owner@example.com"], ...verify });
const t150 = thresholds(fl, 150)!;
const sp = milestoneEmail("special", { ...view, boardEmail: "board@example.com" }, ["A1", "B2"], t150);
assert.match(sp.text, /720\.306\(3\)/);
assert.match(sp.text, /not a signature or a vote/);
assert.match(sp.text, /- A1\n- B2/);
assert.match(milestoneEmail("pass", { ...view, boardEmail: "board@example.com" }, ["A1"], t150).text, /two-thirds/);
composeGmailMessage({ to: ["owner@example.com"], ...sp });
console.log("amendment selftest ok");
