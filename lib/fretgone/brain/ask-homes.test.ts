import assert from "node:assert/strict";
import { test } from "node:test";
import { askHomes } from "./ask-homes";
import { waitingLine } from "./case-file";

(async () => {
  const got: Record<string, unknown>[] = [];
  const start = async (b: Record<string, unknown>) => { got.push(b); return "ref1"; };
  const now = new Date("2026-12-26T18:00:00Z");
  const said = "I am Ana, unit 4, ana@example.com. Unit 5 is bob@example.com.";
  const ask = { who: "every_home", answer: "choose", title: "Should we repaint the fence?", choices: ["Yes", "No"], association: "Palm HOA", their_name: "Ana", their_email: "Ana@example.com", list: ["Unit 4, ana@example.com", "Unit 5, bob@example.com"] };
  assert.deepEqual((await askHomes({ title: "x" }, said, start, now)).missing, ["choices", "association", "their_name", "their_email", "their own unit or address (their home only, no neighbor's; they pass a link on)"]);
  // AI 编的邮箱一封都不发。
  assert.match(String((await askHomes({ ...ask, list: [...ask.list, "Unit 6, cy@example.com"] }, said, start, now)).error), /never gave this address: cy@example.com/);
  assert.match(String((await askHomes({ ...ask, their_email: "me@example.com" }, said, start, now)).error), /me@example.com/);
  assert.equal(got.length, 0);
  const ok = await askHomes(ask, said, start, now);
  assert.deepEqual(ok, { sent: false, waiting_for: "Ana's yes; the email we just sent to ana@example.com says how to give it", sent_to: "ana@example.com", homes: 2, last_day: "2027-01-09" });
  assert.deepEqual([got[0].by, got[0].owners, got[0].closeAt, got[0].options, got[0].how], ["owner", "Unit 4, ana@example.com\nUnit 5, bob@example.com", "2027-01-09T20:00:00-08:00", [{ text: "Yes" }, { text: "No" }], undefined]);
  assert.equal((await askHomes({ ...ask, last_day: "2027-01-20", for_board: true }, said, start, now)).last_day, "2027-01-20");
  assert.equal(got[1].by, "board");
  // 请人签名：要有给人签的正文，不能留空格；够几份一起交下去。
  const sign = { ...ask, answer: "sign", choices: undefined, title: "Call a special meeting", signatures_needed: 2 };
  assert.deepEqual((await askHomes(sign, said, start, now)).missing, ["what_they_read"]);
  assert.match(String((await askHomes({ ...sign, what_they_read: "We ask [the Board] to meet." }, said, start, now)).error), /blank: \[the Board\]/);
  await askHomes({ ...sign, what_they_read: "We ask the Board to call a special meeting." }, said, start, now);
  assert.deepEqual([got[2].how, got[2].enough, got[2].background, got[2].options, got[2].named], ["sign", 2, "We ask the Board to call a special meeting.", undefined, undefined]);
  // 只问点名的人，写一段话。
  const named = await askHomes({ ...ask, who: "named_people", answer: "write", choices: undefined, list: ["Bob, bob@example.com"] }, said, start, now);
  assert.deepEqual([named.people, got[3].named, got[3].how, got[3].enough], [1, true, "write", undefined]);
  // 只通知不用回：要有给人读的正文；交下去是 read，不带选项。
  const notice = { ...ask, answer: "none", choices: undefined, title: "Pool closed Friday" };
  assert.deepEqual((await askHomes(notice, said, start, now)).missing, ["what_they_read"]);
  const told = await askHomes({ ...notice, what_they_read: "The pool is closed on Friday." }, said, start, now);
  assert.deepEqual([told.notice, got[4].how, got[4].options, got[4].background], [true, "read", undefined, "The pool is closed on Friday."]);
  // 底下说填得不对，原话退回去。
  assert.equal((await askHomes(ask, said, async () => { throw new Error("Two of the choices say the same thing."); }, now)).error, "Two of the choices say the same thing.");
  console.log("ok: ask-homes");
})();

// 证人陈述：州名认得才收，只跟着写一段话走。
void (async () => {
  const bodies: Record<string, unknown>[] = [];
  const keep = async (b: Record<string, unknown>) => (bodies.push(b), "r");
  const write = { who: "named_people", answer: "write", title: "What you saw", association: "Oak HOA", their_name: "Ann", their_email: "ann@example.com", list: ["Bob, bob@example.com"] };
  const said = "ann@example.com bob@example.com";
  assert.match(String((await askHomes({ ...write, statement_state: "Narnia" }, said, keep)).error), /state/);
  assert.ok((await askHomes({ ...write, statement_state: "CA" }, said, keep)).statements);
  assert.equal(bodies[0].statement, "California");
  await askHomes({ ...write, answer: "choose", choices: ["a", "b"], statement_state: "California" }, said, keep);
  assert.equal(bodies[1].statement, undefined);
})();

test("只有他自己一户：收下，说清回 YES 之后拿链接，邻居自己加", async () => {
  let body: Record<string, unknown> = {};
  const out = await askHomes({ who: "every_home", answer: "sign", title: "t", what_they_read: "w", association: "A", their_name: "Ann", their_email: "a@x.com", list: ["101, Ann, a@x.com"] }, "a@x.com", async (b) => { body = b; return "ref"; });
  assert.equal(body.owners, "101, Ann, a@x.com");
  assert.equal(body.by, "owner");
  assert.match(String(out.link), /pass on/);
  const line = waitingLine([out], false, false);
  assert.match(line, /link to pass on to your neighbors/);
  assert.doesNotMatch(line, /goes to 1 home/);
  assert.match(waitingLine([out], true, false), /给邻居的链接/);
});
