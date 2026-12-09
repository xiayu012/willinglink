// AI 秘书会议：纯函数自测。
import assert from "node:assert/strict";
import { buildPackage, cleanFields } from "../lib/fretgone/bank-access/documents";
import { formatWhen, type Member, outcome, packageFields, validMeetingTime, votingState } from "../lib/fretgone/board-meeting/rules";

const now = new Date("2027-01-01T00:00:00Z");
assert.equal(validMeetingTime(new Date("2027-01-04T00:00:00Z"), now), false);
assert.equal(validMeetingTime(new Date("2027-01-05T00:00:00Z"), now), true);
const at = new Date("2027-01-10T18:00:00Z");
assert.equal(votingState(at, new Date("2027-01-10T17:00:00Z")), "before");
assert.equal(votingState(at, new Date("2027-01-10T17:55:00Z")), "open");
assert.equal(votingState(at, new Date("2027-01-10T22:00:00Z")), "closed");

const m = (email: string, p: Partial<Member>): Member => ({ email, name: email.split("@")[0], willing_signer: false, willing_secretary: false, vote: null, manager_choice: null, signed_name: null, ...p });
const four = [
  m("ann@x.test", { vote: "yes", willing_signer: true, willing_secretary: true, manager_choice: "keep" }),
  m("bob@x.test", { vote: "yes", willing_signer: true, manager_choice: "revoke" }),
  m("cat@x.test", { vote: "no" }),
  m("dan@x.test", {}),
];
let o = outcome(four);
assert.equal(o.passed, false); // 2/4 不过半
four[2].vote = "yes"; four[2].manager_choice = "revoke";
o = outcome(four);
assert.equal(o.passed, true);
assert.equal(o.managerAccess, "revoke");
assert.equal(o.secretary?.email, "ann@x.test");
const fields = packageFields(four, at, "America/Los_Angeles", "https://meet.example/abc");
assert.ok(cleanFields(fields), "fields must pass the bank-access validator");
const text = buildPackage(fields).map((s) => s.lines.join("\n")).join("\n");
assert.ok(text.includes("For 3") && text.includes("ann") && text.includes("revoked"));
const keep = buildPackage({ ...fields, managerAccess: "keep" }).map((s) => s.lines.join("\n")).join("\n");
assert.ok(keep.includes("only as the Board directs") && !keep.includes("is revoked"));
assert.match(formatWhen(at, "America/Los_Angeles"), /^Sunday, January 10, 2027 at 10:00 AM PST$/);
console.log("board-meeting selftest ok");
