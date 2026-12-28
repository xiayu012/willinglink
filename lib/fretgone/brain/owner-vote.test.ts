import assert from "node:assert/strict";
import { holdOwnerVote, localTime, OWNER_VOTE_TOOL, ownerVote } from "./owner-vote";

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
  await ownerVote({ ...vote, for: "charge", total: "9000", documents_percent: "67" }, `${said} Our CC&Rs need two-thirds.`, start);
  assert.deepEqual([(got[1].answers as { docsPct: string }).docsPct, got[1].dues], ["67", undefined]);
  // 底下说通知期不够，原话退回去让 AI 告诉他。
  assert.match(String((await ownerVote(vote, said, async () => { throw new Error("Owners need at least 10 days’ notice. Pick a later meeting."); })).error), /10 days/);
  // 章程的数、网上投票、份额：他没说过的一律退回去问。
  const full = { ...vote, documents_percent: "67", documents_quorum_percent: "40", documents_notice_days: "30", documents_count: "voting", online_voting: true, homes: ["Unit 1, Ana, ana@example.com, 60%", "Unit 2, Bo, bo@example.com, 40%"] };
  const before = got.length;
  const no = String((await ownerVote(full, said, start)).error);
  for (const what of ["documents_percent", "documents_quorum_percent", "documents_notice_days", "percentages", "online_voting"]) assert.ok(no.includes(what), what);
  assert.match(String((await ownerVote({ ...vote, documents_quorum_percent: "40" }, `${said} quorum 40`, start)).error), /what percentage/);
  assert.equal(got.length, before);
  await ownerVote(full, `${said} It takes 67% of votes cast, quorum 40%, 30 days notice, online voting is allowed. Unit 1 has 60%, unit 2 has 40%.`, start);
  const b = got[before] as { online: boolean; byShare: boolean; answers: Record<string, string> };
  assert.deepEqual([b.online, b.byShare, b.answers.quorum, b.answers.docsNotice, b.answers.docsBase], [true, true, "40", "30", "voting"]);
  const told = await ownerVote(vote, said, async () => ({ threshold: ["x"] }));
  assert.deepEqual(told.tell_them_before_they_say_yes, { threshold: ["x"] });
  // 不涉钱的议题：不问金额和日期；业主自己发不了，先凑签名；名字不许编；比例没读到就问。
  const who = `${said} Remove director Dan Lee. Candidates Ann Poe and Raj Kim.`;
  const base = { ...vote, for: "removal", person: "Dan Lee", they_are_a_director: true, monthly: undefined, budget: undefined, what_it_pays: undefined, starts_on: undefined };
  const at = got.length;
  assert.deepEqual((await ownerVote(base, who, start)).missing, ["documents_percent"]);
  assert.match(String((await ownerVote({ ...base, they_are_a_director: false }, who, start)).not_this_way), /sign a request/);
  assert.match(String((await ownerVote({ ...base, state: "Florida", condo: false }, who, start)).not_this_way), /in writing/);
  assert.match(String((await ownerVote({ ...base, person: "Sue Fox", threshold_unknown: true }, who, start)).error), /Sue Fox/);
  assert.equal(got.length, at);
  await ownerVote({ ...base, threshold_unknown: true }, who, start);
  await ownerVote({ ...base, for: "election", candidates: ["Ann Poe", "Raj Kim"], seats: "1" }, who, start);
  await ownerVote({ ...base, for: "amendment", condo: true, motion: "No rentals under 30 days." }, who, start);
  assert.deepEqual(got.slice(at).map((b) => (b.motion as { kind: string }).kind), ["removal", "election", "amendment"]);
  // AI 叫的那一层：只说哪一种，退回这一种要的格子和规矩；事实齐了当场办；不认得的名字什么都不办。
  const n = got.length;
  const names = (r: Record<string, unknown>) => (r.fields as { key: string }[]).map((f) => f.key);
  for (const kind of OWNER_VOTE_TOOL.function.parameters.properties.for.enum) {
    const asked = await holdOwnerVote({ for: kind }, who, start);
    for (const k of asked.missing as string[]) assert.ok(names(asked).includes(k), `${kind} ${k}`);
    assert.match(String(asked.rules), /only from their words or files/);
    assert.equal(names(asked).includes("monthly"), kind === "dues");
    assert.equal(names(asked).includes("candidates"), kind === "election");
  }
  assert.match(String((await holdOwnerVote({ for: "dues", facts: { ...vote, dues: "350" } }, said, start)).error), /nothing was set up.*dues/);
  assert.deepEqual(names(await holdOwnerVote({ for: "dues", facts: { ...vote, meeting: "January 20" } }, said, start))[0], "meeting");
  assert.equal(got.length, n);
  const { for: _, ...facts } = vote;
  const set = await holdOwnerVote({ for: "dues", facts }, said, start);
  assert.match(String(set.waiting_for), /Bo's yes/);
  assert.match(String(set.now), /what it takes to pass/);
  assert.equal(got.length, n + 1);
  console.log("ok: owner-vote");
})();
