// npx tsx lib/fretgone/brain/letter-blanks.test.ts
import assert from "node:assert/strict";
import { rightYear, blanksIn, fillBlankSlots, fillDates, fillHis, takeNotes, tidyBlanks } from "./letter-blanks";
import { ownLetter } from "./own-letter";

// 2026-12-26 是周六（太平洋时间），UTC 已经是 27 号。
const now = new Date("2026-12-27T03:00:00Z");
{
  // 句子中间的二选一被拿走时，不留半句。
  const t = takeNotes('It must give a deadline to cure. I do not [CONFIRM BEFORE SENDING: "recall receiving" / "have a record of receiving"] a notice like that before the fine. Please send me every notice.\nThe board owes it [Counsel to confirm: the amount].');
  assert.equal(t.body, "It must give a deadline to cure. Please send me every notice.\nThe board owes it.");
  assert.equal(t.notes.length, 2);
}
assert.equal(fillDates("by [date, about 14 days out].", now), "by January 11, 2027.");
assert.equal(fillDates("by [date, 10 business days out]", now), "by January 8, 2027");
assert.equal(fillDates("[today's date]", now), "December 26, 2026");
assert.equal(fillDates("[14 days from today]", now), "January 11, 2027");
for (const kept of ["[date]", "[14] days", "[14/30] days", "[date, 14 days after the meeting]", "[date of the notice]", "[number of days]"]) assert.equal(fillDates(kept, now), kept);

assert.equal(tidyBlanks("To the Board of Directors, [HOA name]\nTo: [HOA name] Board of Directors\nDear [Manager name],\nDear [Board President's name],\nDear [name],", now), "To the Board of Directors\nTo: Board of Directors\nDear Manager,\nDear Board President,\nDear [name],");
assert.equal(tidyBlanks("Dear Board,\nMy phone is off.\n\nThank you,\n[Your name]\n[Phone / email]\n[Unit #]\n[Date]\nEmail: [your email]\n[Phone] | [Email]", now), "Dear Board,\nMy phone is off.\n\nThank you,\n[Your name and unit]");
// 信头的电话邮箱和签名空去掉，单独一行的 [Date] 填今天；句子里的空不动。
assert.equal(tidyBlanks("[Your name]\n[Phone / email]\n\n[Date]\n\nDear Board,\nCall me at [phone] by [date].\n\nSincerely,\n\n[Your signature]\n[Your name]", now), "[Your name]\n\nDecember 26, 2026\n\nDear Board,\nCall me at [phone] by [date].\n\nSincerely,\n\n[Your name]");

assert.equal(fillHis("I own Unit [unit number].\n[Your name]\n[Unit / address]\n[Unit #]\n[Association mailing address]", { name: "Jane Doe", home: "12 Palm Way, Unit 3" }), "I own Unit 3.\nJane Doe\n12 Palm Way, Unit 3\nUnit 3\n[Association mailing address]");
assert.equal(fillHis("[Unit #]\n[property address]", { home: "12 Palm Way" }), "[Unit #]\n12 Palm Way");
assert.equal(fillHis("[Your name]", {}), "[Your name]");

assert.deepEqual(ownLetter("Subject: Gate\n\nDear [Manager name],\nPlease fix it.\n\nThank you,\n[Your name]\n[Phone]"), { subject: "Gate", body: "Dear Manager,\nPlease fix it.\n\nThank you,\n[Your name]" });
// 别人的空不拿他的填。
assert.equal(fillHis("Board President [name]\n[address]", { name: "Jane Doe", home: "12 Palm Way" }), "Board President [name]\n[address]");
// 两个 [date] 是两件事，两格；写明是谁的处处换。
const body = "I paid on [date]. Reply by [date] please.\n[Your name]\nAgain: [Your name]";
const slots = blanksIn("Notice of [date]", body);
assert.deepEqual(slots.map((x) => x.label), ["I paid on [date]", "Reply by [date] please", "Your name", "Notice of [date]"]);
assert.equal(fillBlankSlots(body, { [slots[1].key]: "May 3", [slots[2].key]: "Jane" }), "I paid on [date]. Reply by May 3 please.\nJane\nAgain: Jane");
assert.equal(fillBlankSlots("Notice of [date]", { [blanksIn("Notice of [date]", body).at(-1)!.key]: "May 1" }, body), "Notice of May 1");
// 标题和正文的 “Unit [number]” 一格；“$”“Unit” 不写两遍。
const fee = "Late fee of $[amount] on Unit [number].";
const one = blanksIn("Late fee, Unit [number]", fee);
assert.equal(one.length, 2);
const typed = { [one[0].key]: "$50", [one[1].key]: "Unit 12" };
assert.equal(fillBlankSlots(fee, typed), "Late fee of $50 on Unit 12.");
assert.equal(fillBlankSlots("Late fee, Unit [number]", typed, fee), "Late fee, Unit 12");
// 年底说“1 月 12 号听证”，信里写成了今年（2026-12-26 线上）。
{
  const dec = new Date("2026-12-26T12:00:00Z"), said = "The board set my fine hearing for January 12 at 6 pm.";
  assert.equal(rightYear("I have been set for a hearing on January 12, 2026 at 6:00 pm.", said, dec), "I have been set for a hearing on January 12, 2027 at 6:00 pm.");
  // 过去的事、他说过年份的、离得不够远的，一个字不动。
  for (const [t, w] of [["The hearing was held on January 12, 2026.", said], ["The board denied my request on January 12, 2026.", said], ["I have a hearing on January 12, 2026.", "hearing January 12, 2026"], ["The hearing is set for December 1, 2026.", said], ["I applied on March 4, 2026.", said], ["A hearing is set for January 12, 2027.", said]]) assert.equal(rightYear(t, w, dec), t, t);
}
console.log("ok: letter-blanks");
