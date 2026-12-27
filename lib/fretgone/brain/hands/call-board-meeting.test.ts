import assert from "node:assert/strict";
import { callBoardMeeting, type Deps, meetingLine } from "./call-board-meeting";

const said = "I am ana@example.com. The other directors are bo@example.com and cy@example.com.";
const ctx = { key: "web:x", said, ip: "1.1.1.1", team: true };
const now = new Date("2027-03-01T12:00:00Z");
const made: { emails: string; meetingAt: string; tz: string }[] = [];
const deps: Deps = { now, isOpen: async () => false, create: async (b) => { made.push(b); return ""; } };
const args = { their_email: "ana@example.com", directors: ["bo@example.com", "cy@example.com"], time_zone: "America/New_York" };

(async () => {
  // 没说时间：五天后当地晚上七点；本人排第一个。
  const got = await callBoardMeeting(args, ctx, deps);
  assert.equal(got.sent, true);
  assert.deepEqual(made[0], { emails: "ana@example.com bo@example.com cy@example.com", meetingAt: "2027-03-07T00:00:00.000Z", tz: "America/New_York" });
  assert.match(meetingLine([got], false), /March 6, 2027.*ana@example\.com: reply YES.*2 other directors are contacted before that/);
  // 说了时间照他的；太近的退回，带着今天的日期。
  await callBoardMeeting({ ...args, meeting_at: "2027-03-10 18:30" }, ctx, deps);
  assert.equal(made[1].meetingAt, "2027-03-10T23:30:00.000Z");
  assert.match(String((await callBoardMeeting({ ...args, meeting_at: "2027-03-02 18:30" }, ctx, deps)).error), /2027-03-01/);
  // 他没打过的地址、没给董事：都不开。
  assert.match(String((await callBoardMeeting({ ...args, directors: ["made@up.com"] }, ctx, deps)).error), /made@up\.com/);
  assert.deepEqual((await callBoardMeeting({ their_email: "ana@example.com", directors: [] }, ctx, deps)).missing, ["directors"]);
  // 邮件渠道的寄件人就是他。
  assert.equal((await callBoardMeeting({ directors: ["bo@example.com"] }, { ...ctx, key: "email:ana@example.com" }, deps)).sent_to, "ana@example.com");
  assert.equal(made.length, 3);
  // 开过的不再开；接口不收时不说开好了。
  const again = await callBoardMeeting(args, ctx, { ...deps, isOpen: async () => true });
  assert.ok(again.already_open && meetingLine([again], true).includes("确认信"));
  const full = await callBoardMeeting(args, ctx, { ...deps, create: async () => "Please try again tomorrow." });
  assert.deepEqual([full.sent, full.error, meetingLine([full], false)], [false, "Please try again tomorrow.", ""]);
  console.log("ok: call-board-meeting");
})();
