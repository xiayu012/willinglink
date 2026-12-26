import assert from "node:assert/strict";
import { askHomes } from "./ask-homes";

(async () => {
  const got: Record<string, unknown>[] = [];
  const start = async (b: Record<string, unknown>) => { got.push(b); return "ref1"; };
  const now = new Date("2026-12-26T18:00:00Z");
  const said = "I am Ana, unit 4, ana@example.com. Unit 5 is bob@example.com.";
  const ask = { question: "Should we repaint the fence?", choices: ["Yes", "No"], association: "Palm HOA", their_name: "Ana", their_email: "Ana@example.com", homes: ["Unit 4, ana@example.com", "Unit 5, bob@example.com"] };
  assert.deepEqual((await askHomes({ question: "x" }, said, start, now)).missing, ["choices", "association", "their_name", "their_email", "homes"]);
  // AI 编的邮箱一封都不发。
  assert.match(String((await askHomes({ ...ask, homes: [...ask.homes, "Unit 6, cy@example.com"] }, said, start, now)).error), /never gave this address: cy@example.com/);
  assert.match(String((await askHomes({ ...ask, their_email: "me@example.com" }, said, start, now)).error), /me@example.com/);
  assert.equal(got.length, 0);
  const ok = await askHomes(ask, said, start, now);
  assert.deepEqual(ok, { sent: false, waiting_for: "Ana's yes; the email we just sent to ana@example.com says how to give it", homes: 2, last_day: "2027-01-09" });
  assert.deepEqual([got[0].by, got[0].owners, got[0].closeAt, got[0].options], ["owner", "Unit 4, ana@example.com\nUnit 5, bob@example.com", "2027-01-09T20:00:00-08:00", [{ text: "Yes" }, { text: "No" }]]);
  assert.equal((await askHomes({ ...ask, last_day: "2027-01-20", for_board: true }, said, start, now)).last_day, "2027-01-20");
  assert.equal(got[1].by, "board");
  // 底下说填得不对，原话退回去。
  assert.equal((await askHomes(ask, said, async () => { throw new Error("Two of the choices say the same thing."); }, now)).error, "Two of the choices say the same thing.");
  console.log("ok: ask-homes");
})();
