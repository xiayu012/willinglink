// npx tsx lib/fretgone/brain/letter-shorten.test.ts
import assert from "node:assert/strict";
import { blanksIn, fillAsks, takeNotes, tidyBlanks, tidySubject } from "./letter-blanks";

const now = new Date("2026-12-27T03:00:00Z");
const tidy = (t: string) => tidyBlanks(t, now);

assert.equal(tidy("On [date], I emailed you. See the notice dated [date] and your letter of [date of letter]. It was served on [date you paid]. The gate is broken since [date]."), "I emailed you. See the notice and your letter. It was served. The gate is broken.");
assert.equal(tidy("We will meet on [date]."), "We will meet on [date].");
assert.equal(tidy("Please reply by [date] and within [number] days."), "Please reply by January 11, 2027 and within 14 days.");
assert.equal(tidy("To the Board of Directors and [Management company, if any]:\n[Phone line, if known]\nI own the home, account [account number, if known]."), "To the Board of Directors:\nI own the home.");
assert.equal(tidy("I own the property at [property address]. I am the owner of [unit number]."), "I own my home. I am the owner of my unit.");
assert.equal(tidy("Please fix it.\n\nSincerely,\n[Your name]\n[Your address]\ncc: [manager name]"), "Please fix it.\n\nSincerely,\n[Your name and unit]");
assert.equal(tidy("Please fix it.\n\n[Name, date]"), "Please fix it.\n\n[Your name and unit]");
assert.equal(tidy("Please reply to me at [email] or [phone]."), "Please reply to me.");
assert.equal(tidy("Please direct mail to [name, email, phone]."), "Please direct mail to [name, email, phone].");
// 第五格起：修饰用的钱数拿掉，要对方付的钱数留着。
const many = "[a] [b] [c] [d] Please reverse the $[amount] late fee. Please pay $[amount].";
assert.equal(tidy(many), "[a] [b] [c] [d] Please reverse the late fee. Please pay $[amount].");
assert.equal(tidySubject("Records request, [unit number]", now), "Records request");
assert.equal(blanksIn("", tidy("Thanks,\n[Your name]\n[Unit number]")).length, 1);
assert.equal(tidy("Thanks,\n[Your name]\nUnit 12"), "Thanks,\n[Your name]\nUnit 12");
assert.equal(tidy("[Property address]\n\nDear Board,\nCall me at [phone]."), "[Property address]\n\nDear Board,\nCall me at [phone].");
console.log("ok: letter-shorten");

// 固定考卷丢分的几题（2026-12-26）。
assert.equal(tidy("I am under contract / making an offer [choose one].\n1. [Thing, e.g., three dogs]\n2. [e.g., a van]\n3. [e.g., renting]\nPlease reply by [answer-by date]."), "I am under contract / making an offer.\n1. [Thing, e.g., three dogs]\nPlease reply by January 11, 2027.");
assert.equal(tidy("I will file by [deadline date from the papers]. I am willing to discuss [amount or schedule you can manage]."), "I will file by the deadline on the papers. I am willing to discuss a schedule.");
assert.equal(tidy("I paid on [payment date], by [payment method], amount $[amount]. The confirmation is [number]. Confirm a zero balance as of [payment date]. Release the lien in [county] County."), "I paid. Confirm a zero balance. Release the lien.");
assert.equal(tidy("Dear [Owner name],\nStatements for [period, e.g. [date] through [date]], so by [deadline date]."), "Dear Owner,\nStatements for [period].");
assert.equal(tidySubject("[Case number] – Request for an account", now), "Request for an account");
console.log("ok: exam cases");

// 2026-12-26 手机走查的滞纳金信：七格只剩署名。
assert.equal(tidy("I paid my dues of $[amount] by [method]. Remove the late fee of $[amount]. Send a statement from [start date, e.g., January 1] to today. I have attached [proof of payment, such as a check]."), "I paid my dues. Remove the late fee. Send a statement to date. I have attached proof of payment.");
assert.equal(tidySubject("Dispute of late fee on [unit number]", now), "Dispute of late fee");
console.log("ok: walk case");

// 第三轮（电脑串读 8 封信）。
assert.equal(tidy("Please reply by [date, 48 hours from sending], within [14] days."), "Please reply by December 28, 2026, within 14 days.");
assert.equal(tidy("Please tell me:\n1. by [date], whether the board approves."), "Please tell me:\n1. by January 11, 2027, whether the board approves.");
assert.equal(tidy("I paid it by [date]. Please refund it."), "I paid it by [date]. Please refund it.");
assert.equal(tidy("A lien for $2,300 [if known] ."), "A lien for $2,300.");
assert.equal(tidySubject("Records, [Owner name]", now), "Records");
assert.equal(tidySubject("Assistance animal for [Name]", now), "Assistance animal");
assert.equal(tidySubject("Answer by [date, 48 hours from sending]", now), "Answer by December 28, 2026");
assert.equal(blanksIn("", "[Your name] [your name] [Role] [your role]").length, 2);
assert.deepEqual(takeNotes("We reply.\n[Counsel to confirm: the Association will not remove it.]\nBye."), { body: "We reply.\nBye.", notes: ["Counsel to confirm: the Association will not remove it."] });
console.log("ok: round three");

// 那件事来得比 14 天早：提前两天要到答复（2026-12-26 从头走一遍时看到“1 月 11 日前告诉我 1 月 1 日交多少”）。
assert.equal(tidy("Please let me know by [date] what I should pay on January 1 without a late charge."), "Please let me know by December 30, 2026 what I should pay on January 1 without a late charge.");
assert.equal(tidy("Please confirm by [date] whether a $250 payment for January will be accepted."), "Please confirm by December 30, 2026 whether a $250 payment for January will be accepted.");
// 1 月 5 日前两天是周日，往前到周五。
assert.equal(tidy("Please tell me by [date] whether the January 5 meeting will happen."), "Please tell me by January 1, 2027 whether the January 5 meeting will happen.");
assert.equal(tidy("Please tell me by [date] whether the March 20 meeting will happen."), "Please tell me by January 11, 2027 whether the March 20 meeting will happen.");
assert.equal(tidy("Please tell me by [date] whether you may allow it. May I also see the file?"), "Please tell me by January 11, 2027 whether you may allow it. May I also see the file?");
// 直接寄出去的那几步只填日期，别的一个字不动。
assert.equal(fillAsks("Reply with:\n\n> Please confirm by [date] what I owe.\n> I paid it by [date].\n\n[Your name]", now), "Reply with:\n\n> Please confirm by January 11, 2027 what I owe.\n> I paid it by [date].\n\n[Your name]");
console.log("ok: ask dates");
