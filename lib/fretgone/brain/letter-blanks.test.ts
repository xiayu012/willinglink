// npx tsx lib/fretgone/brain/letter-blanks.test.ts
import assert from "node:assert/strict";
import { blanksIn, fillBlankSlots, fillDates, fillHis, tidyBlanks } from "./letter-blanks";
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

assert.equal(fillHis("I own Unit [unit number].\n[Your name]\n[Unit / address]\n[Unit #]\n[Association mailing address]", { name: "Jane Doe", home: "12 Palm Way, Unit 3" }), "I own Unit 3.\nJane Doe\n12 Palm Way, Unit 3\nUnit 3\n[Association mailing address]");
assert.equal(fillHis("[Unit #]\n[property address]", { home: "12 Palm Way" }), "[Unit #]\n12 Palm Way");
assert.equal(fillHis("[Your name]", {}), "[Your name]");

assert.deepEqual(ownLetter("Subject: Gate\n\nDear [Manager name],\nPlease fix it.\n\nThank you,\n[Your name]\n[Phone]"), { subject: "Gate", body: "Dear Manager,\nPlease fix it.\n\nThank you,\n[Your name]" });
// 别人的空不拿他的填。
assert.equal(fillHis("Board President [name]\n[address]", { name: "Jane Doe", home: "12 Palm Way" }), "Board President [name]\n[address]");
// 两个 [date] 是两件事，两格；写明是谁的处处换。
const body = "I paid on [date]. Reply by [date] please.\n[Your name]\nAgain: [Your name]";
const slots = blanksIn("Notice of [date]", body);
assert.deepEqual(slots.map((x) => x.label), ["Notice of [date]", "I paid on [date]", "Reply by [date] please", "Your name"]);
assert.equal(fillBlankSlots(body, { [slots[2].key]: "May 3", "[Your name]": "Jane" }), "I paid on [date]. Reply by May 3 please.\nJane\nAgain: Jane");
assert.equal(fillBlankSlots("Notice of [date]", { [slots[0].key]: "May 1" }, "title"), "Notice of May 1");
console.log("ok: letter-blanks");
