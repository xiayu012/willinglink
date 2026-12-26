import assert from "node:assert/strict";
import { localTime, ownerVote } from "./owner-vote";

(async () => {
  assert.equal(localTime("2027-01-20T19:00", "America/Phoenix"), "2027-01-21T02:00:00.000Z");
  assert.equal(localTime("2027-07-20 19:00", "America/New_York"), "2027-07-20T23:00:00.000Z");
  assert.equal(localTime("2027-03-14T08:00", "America/Los_Angeles"), "2027-03-14T15:00:00.000Z");
  assert.equal(localTime("January 20", "America/Phoenix"), "");
  assert.equal(localTime("2027-01-20T19:00", "Mars/Base"), "");

  const got: Record<string, unknown>[] = [];
  const start = async (b: Record<string, unknown>) => { got.push(b); };
  const said = "I am Bo, bo@example.com, unit 2. Unit 1 is ana@example.com. Unit 3 has no email.";
  const vote = {
    for: "dues", monthly: "$350", monthly_now: "250", what_it_pays: "the insurance premium", budget: "Insurance 12,600", association: "Birch HOA", state: "Arizona",
    meeting: "2027-01-20T19:00", time_zone: "America/Phoenix", starts_on: "2027-03-01", their_name: "Bo", their_email: "Bo@example.com", homes: ["Unit 1, Ana, ana@example.com", "Unit 2, Bo, bo@example.com", "Unit 3"],
  };
  assert.deepEqual((await ownerVote({ for: "dues" }, said, start)).missing, ["association", "state", "their_name", "their_email", "homes", "time_zone", "meeting", "starts_on", "what_it_pays", "monthly", "monthly_now", "budget"]);
  assert.deepEqual((await ownerVote({ ...vote, for: "charge" }, said, start)).missing, ["total"]);
  // AI 编的邮箱不许用，董事的也一样。
  assert.match(String((await ownerVote({ ...vote, homes: [...vote.homes, "Unit 4, cy@example.com"] }, said, start)).error), /never gave this address: cy@example.com/);
  assert.match(String((await ownerVote({ ...vote, other_directors: ["dee@example.com"] }, said, start)).error), /dee@example.com/);
  assert.equal(got.length, 0);
  const ok = await ownerVote(vote, said, start);
  assert.equal(ok.sent, false);
  assert.match(String(ok.waiting_for), /^Bo's yes; .*bo@example.com/);
  assert.deepEqual([got[0].directors, got[0].at, got[0].dueOn, got[0].dues], ["bo@example.com", "2027-01-21T02:00:00.000Z", "2027-03-01", { now: "250", monthly: "$350", lines: "Insurance 12,600" }]);
  assert.equal(String(got[0].owners).split("\n").length, 3);
  // 章程自己写了比例的照章程；没说的不替他猜。
  assert.equal((got[0].answers as { docs?: string }).docs, undefined);
  await ownerVote({ ...vote, for: "charge", total: "9000", documents_percent: "67" }, said, start);
  assert.deepEqual([(got[1].answers as { docsPct: string }).docsPct, got[1].dues], ["67", undefined]);
  // 底下说通知期不够，原话退回去让 AI 告诉他。
  assert.match(String((await ownerVote(vote, said, async () => { throw new Error("Owners need at least 10 days’ notice. Pick a later meeting."); })).error), /10 days/);
  console.log("ok: owner-vote");
})();
