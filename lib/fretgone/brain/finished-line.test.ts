import assert from "node:assert/strict";
import { finishedFrom, finishedLine, outcomeSaid, saveFinished } from "./finished-line";

// 五段编的对话：名字、小区、地址、金额、日期、编号都不许漏出来。
const chat = (subject: string, to: string, body: string, ...after: [string, string][]) => [
  { role: "user", content: body },
  { role: "assistant", content: `Here is the letter.\n\n---\n\nSubject: ${subject}\n\nDear ${to},\n\n${body}\n\nSincerely,\nMarisol Vantongeren\nUnit 4B, 1182 Quillfeather Lane\n\n---\n\nDid you keep the notice?` },
  ...after.flatMap(([u, a]) => [{ role: "user", content: u }, { role: "assistant", content: a }]),
];
const cases = [
  { m: chat("Request for hearing on $350 fine - Marisol Vantongeren, Unit 4B", "Board of Directors of Brindlewood Heights", "I got a fine dated March 3, 2026.", ["They waived the fine!", "Good."]), want: "Owner to board: request for hearing on fine; then: the charge or notice was dropped" },
  { m: chat("Quillfeather Lane roof leak repair request (case FG-88213)", "Mr. Okonjo, Property Manager", "Water comes in at 1182 Quillfeather Lane.", ["The manager fixed it yesterday.", "Glad."]), want: "Owner to manager: roof leak repair request; then: the work was done" },
  { m: chat("Brindlewood records request from Marisol", "Secretary", "Please send the books.", ["Dana Przybylski here: they agreed.", "Good."]), want: "Owner to board: records request; then: the other side agreed" },
  { m: chat("Dog barking at 14 Hollis Ct - complaint about Raymond Teague", "Raymond", "Your dog barks at night.", ["问题解决了", "好。"]), want: "Owner to the other side: dog barking complaint; then: the owner said it is resolved" },
  { m: chat("EV charger application, Vantongeren, 2026-03-09", "Brindlewood Board", "I want a charger.", ["They approved it.", "Great."]), want: "Owner to board: charger application; then: the request was approved" },
];
const SECRET = /marisol|vantongeren|brindlewood|heights|quillfeather|lane|hollis|raymond|teague|okonjo|dana|przybylski|march|2026|350|88213|1182|4b|\$|@|\d/i;
for (const c of cases) {
  const got = finishedFrom(c.m)!;
  assert.equal(got.steps, c.want);
  assert.ok(!SECRET.test(`${got.steps} ${got.endsWhen}`), got.steps);
}

// 两封信：中间那步写明还没结果。改稿不另算一步。
const two = [...chat("Request for repair of fence", "Board", "x"), ...chat("Request for repair of fence", "Board", "x"), ...chat("Second request: repair of fence", "Board", "x")];
assert.equal(finishedLine(two, "fixed")!.steps, "Owner to board: request for repair of fence; then: no result yet, so the next letter went out\nOwner to board: second request repair of fence; then: the work was done");

// 主题只剩一个实词、或没写过信：不记。
assert.equal(finishedLine(chat("Marisol and Brindlewood", "Board", "x"), "solved"), undefined);
assert.equal(finishedLine([{ role: "user", content: "They agreed." }], "agreed"), undefined);

for (const no of ["Have they agreed?", "They haven't fixed it yet.", "If they agreed, what next?", "The board agreed to meet but nothing else.", "They fixed it, and it is leaking again.", "I want them to waive the fine.", "他们还没同意", "他们同意了吗", "修好了但又漏了", "How do I get this resolved"]) assert.equal(outcomeSaid(no), undefined, no);
assert.equal(outcomeSaid("Good news. The HOA has approved my solar panels."), "approved");
assert.equal(outcomeSaid("The fee was refunded."), "dropped");

// 开关默认关：一条语句都不发。
const sql = (() => { throw new Error("must not write"); }) as never;
delete process.env.FRETGONE_SAVE_RUNS;
void saveFinished(sql, "web:1", { endsWhen: "a", steps: "b" }, async () => { throw new Error("must not encode"); }).then((wrote) => assert.equal(wrote, false));
