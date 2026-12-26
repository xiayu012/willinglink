// npx tsx lib/fretgone/brain/letter-blanks.test.ts
import assert from "node:assert/strict";
import { fillDates, fillHis, tidyBlanks } from "./letter-blanks";
import { ownLetter } from "./own-letter";

// 2026-12-26 是周六（太平洋时间），UTC 已经是 27 号。
const now = new Date("2026-12-27T03:00:00Z");
assert.equal(fillDates("by [date, about 14 days out].", now), "by January 11, 2027.");
assert.equal(fillDates("by [date, 10 business days out]", now), "by January 8, 2027");
assert.equal(fillDates("[today's date]", now), "December 26, 2026");
assert.equal(fillDates("[14 days from today]", now), "January 11, 2027");
for (const kept of ["[date]", "[14] days", "[14/30] days", "[date, 14 days after the meeting]", "[date of the notice]", "[number of days]"]) assert.equal(fillDates(kept, now), kept);

assert.equal(tidyBlanks("To the Board of Directors, [HOA name]\nTo: [HOA name] Board of Directors\nDear [Manager name],\nDear [Board President's name],\nDear [name],", now), "To the Board of Directors\nTo: Board of Directors\nDear Manager,\nDear Board President,\nDear [name],");
assert.equal(tidyBlanks("Dear Board,\nMy phone is off.\n\nThank you,\n[Your name]\n[Phone / email]\n[Unit #]\n[Date]\nEmail: [your email]\n[Phone] | [Email]", now), "Dear Board,\nMy phone is off.\n\nThank you,\n[Your name]\n[Unit #]");
// 信头的日期和句子里的空不动。
assert.equal(tidyBlanks("[Date]\n\nDear Board,\nCall me at [phone].\n\nSincerely,\n[Your name]", now), "[Date]\n\nDear Board,\nCall me at [phone].\n\nSincerely,\n[Your name]");

assert.equal(fillHis("I own Unit [unit number].\n[Your name]\n[Unit / address]\n[Unit #]\n[property address]", { name: "Jane Doe", home: "Unit 12" }), "I own Unit 12.\nJane Doe\nUnit 12\nUnit 12\n[property address]");
assert.equal(fillHis("[Your name]", {}), "[Your name]");

assert.deepEqual(ownLetter("Subject: Gate\n\nDear [Manager name],\nPlease fix it.\n\nThank you,\n[Your name]\n[Phone]"), { subject: "Gate", body: "Dear Manager,\nPlease fix it.\n\nThank you,\n[Your name]" });
console.log("ok: letter-blanks");
