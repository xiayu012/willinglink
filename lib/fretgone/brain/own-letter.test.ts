import assert from "node:assert/strict";
import { honest } from "./claimed";
import { letterAt, letterWatch, ownLetter } from "./own-letter";
import { fillDates } from "./letter-blanks";
import { replyBy } from "@/workers/gmail/thread-tags.mjs";

// 没有落款语的信，网页也认（和邮件同一处代码）。
{
  const reply = 'Send this with the subject "Fence fine".\n\n---\n\nTo the Board of Directors, [HOA name]\n\nI dispute the fine.\n\nSam Lee, 12 Palm Way\n\n---\n\nDid you get a notice?';
  assert.deepEqual(ownLetter(reply), { subject: "Fence fine", body: "To the Board of Directors\n\nI dispute the fine.\n\nSam Lee, 12 Palm Way" });
  assert.equal(ownLetter("To the board you should write first."), undefined);
}

// 2026-12-24 手机走查的两封：信头要带上，主题从 “Re:” 行取。
{
  const head = "[Your name]\n[Property address]\n[Date]\n\n\nTo the Board of Directors, [HOA name]\n[Association mailing address]\n\nRe: Request for hearing on $200 fine\n\nI request a hearing.\n\nSincerely,\n[Your name]";
  const reply = `Here is the letter.\n\n---\n\n${head}\n\n---\n\nOne question: what date is on the notice?`;
  assert.deepEqual(ownLetter(reply), { subject: "Request for hearing on $200 fine", body: head.replace(", [HOA name]", "").replace("[Date]", fillDates("[today]")) });
  assert.equal(reply.slice(...letterAt(reply)!), head);
  const late = "To: [Manager name], Property Manager\nCopy: [Board President name]\n\n**Re:** Late fee on Unit [#]\n\nPlease reverse it.\n\n[Your name]\n[Phone] | [Email]\n\n---\n\nWhat date did you pay?";
  assert.equal(ownLetter(`Here it is.\n\n---\n\n${late}`)?.subject, "Late fee on Unit [#]");
  const after = "To: The Board\nCc: The manager\n\n**Subject:** Gate fob\n\nDear Board,\nPlease turn it on.\n\nSincerely,\nJane Doe";
  const got = ownLetter(`I wrote this for you.\n\n${after}`)!;
  assert.equal(got.subject, "Gate fob");
  assert.ok(got.body.startsWith("To: The Board\nCc: The manager"), got.body);
  const dated = ownLetter("Send this today:\n\nJane Doe\n12 Oak Drive\nAustin, TX 78701\nDecember 24, 2026\n\nDear Board,\nPlease fix it.\n\nSincerely,\nJane Doe")!;
  assert.ok(dated.body.startsWith("Jane Doe\n12 Oak Drive"), dated.body);
}

// 信里业主说自己做过的事，不是 AI 吹牛（二号笔记的两个样例句）。
const letter = "Subject: Gate fob\n\nDear Board,\nOn May 3 I emailed you about my gate fob.\nI have filed a written request and had no answer.\n\nThank you,\n[Your name]\nUnit 4";
const reply = `I've sent it to the board.\n\n${letter}\n\nI put a letter in your cart.`;
const out = honest(reply, [], [], false, true);
assert.ok(out.includes(letter), out);
// 信外面的照查。
assert.ok(!out.includes("I've sent it") && out.includes("Nothing has been sent yet"));

assert.deepEqual(ownLetter(reply), { subject: "Gate fob", body: letter.replace("Subject: Gate fob\n\n", "") });

// selfstep 测试里的样例：没有主题行。
assert.deepEqual(ownLetter("Here is the message.\n\nDear Board,\nMy gate fob was turned off. Please turn it back on.\n\nThank you,"),
  { subject: "A written request", body: "Dear Board,\nMy gate fob was turned off. Please turn it back on.\n\nThank you," });

// 落款后的聊天话和脚注不进信。
const tail = ownLetter("Dear Board,\nPlease send the records.\nThank you.\n\nSincerely,\n\nJane Doe\n\nSend it by certified mail.\n\nI left out the exact time limit because I have not read the text for it. Ask me to look it up and I will.");
assert.equal(tail?.body, "Dear Board,\nPlease send the records.\nThank you.\n\nSincerely,\n\nJane Doe");

// 认不出落款就当没有信。
assert.equal(ownLetter("Dear Board,\nPlease fix the gate. Let me know if you want changes."), undefined);
assert.equal(ownLetter("Ask the board in writing. Thank you."), undefined);
// 电脑串 12 个真实回话里取不到的几种写法。
const body = "Dear Board,\nOn May 3 I emailed you about my gate fob.\n\nThank you,\n[Your name]";
const quoted = `Send this:\n\n${"Subject: Gate fob\n\n" + body}`.replace(/^(?!Send this)/gm, "> ").replace("> \n", "") + "\n\nBefore you send:\n- Keep a copy.";
assert.deepEqual(ownLetter(quoted), { subject: "Gate fob", body });
assert.ok(honest(quoted, [], [], false, true).includes("> On May 3 I emailed you"));
assert.deepEqual(ownLetter(`Copy this:\n\n\`\`\`\nSubject: Gate fob\n\n${body}\n\`\`\`\n\nSend it today.`), { subject: "Gate fob", body });
const brackets = "Subject: Records\n\n[Owner's name],\nPlease send the records.\n\n[Your name]\n[Your unit address]\n[Phone and email]";
assert.deepEqual(ownLetter(`${brackets}\n\n---\nSend it today…`), { subject: "Records", body: "[Owner's name],\nPlease send the records.\n\n[Your name and unit]" });
// 两封取后一封。
assert.equal(ownLetter(`Dear Board,\nOld one.\nThank you,\n\nOr send this instead.\n\nDear Manager,\nNew one.\n\nSincerely,\nJane\n---\nSend it today…`)?.body, "Dear Manager,\nNew one.\n\nSincerely,\nJane");
assert.equal(ownLetter("Dear Board,\nPlease.\n\nThanks,\n---\nBefore you send:")?.body, "Dear Board,\nPlease.\n\nThanks,");
// 引用的法条不是信。
assert.equal(ownLetter("The statute says:\n> The association shall keep records."), undefined);
// 16zb012：落款是一句带方括号的话，后面跟一行 “---”。
const dashed = "To [Property Manager] and the [HOA name] Board,\nPlease fix the gate.\n\nReply to [email]. [Name], owner\n---\nSend it by certified mail.";
assert.equal(ownLetter(`Here it is.\n\n${dashed}`)?.body, "To the Property Manager and the Board,\nPlease fix the gate.\n\nReply to [email]. [Name], owner");
assert.equal(ownLetter("Dear Board,\nPlease fix it.\n---\nMore."), undefined);
// 法院答辩状不给发送框；写给协会、提到官司的信照给。
for (const court of [
  "IN THE [COURT NAME] COURT OF [COUNTY] COUNTY\n\nANSWER AND DEFENSES\n\nDear Clerk,\nI deny it.\n\nSincerely,\n[Your name]",
  "Dear Clerk of Court,\nThis is my response.\n\nSincerely,\n[Your name]",
  "Subject: Answer to complaint\n\nDear Sir,\nI deny it.\n\nThank you,",
  "To the Court,\n1. Denied.\nWHEREFORE, Defendant asks for dismissal.\n\nRespectfully,\n[Your name]",
]) assert.equal(ownLetter(court), undefined, court);
assert.ok(ownLetter("Dear Board,\nI was served with your lawsuit. Please agree to more time to answer and send me the ledger.\n\nSincerely,\n[Your name]"));
// “To:” 起头、落款只有一行带好几样的占位。
{
  const reply = "Was there a sign at the entrance?\n\nTo: Board of Directors and [manager's name], [HOA name]\nCopy: [towing company]\n\nRe: Tow of my vehicle\n\nOn [date], you towed my car from my own space. I paid $300.\n\nPlease refund the $300.\n\n[Your name, unit, phone, email]";
  const found = ownLetter(reply);
  assert.ok(found?.body.startsWith("To: Board of Directors") && found.body.includes("refund the $300"), JSON.stringify(found));
  assert.ok(!found!.body.includes("sign at the entrance"));
}
// 聊天话里的 “To:” 没有署名，不算信。
assert.equal(ownLetter("Send it like this.\n\nTo: the board and the manager\n\nThen wait ten days."), undefined);
console.log("ok: own-letter");
process.exit(0);

// 发信按钮给谁直接抄送带案号。
assert.equal(letterWatch("Dear Board of Directors,\nPlease fix it."), true);
assert.equal(letterWatch("Dear Property Manager,\nPlease fix it."), true);
assert.equal(letterWatch("Dear Mr. Lee,\nPlease fix it.", "management_company"), true);
assert.equal(letterWatch("Dear Neighbor,\nPlease stop.", "board"), "remind");
assert.equal(letterWatch("Dear County Code Board,\nPlease inspect.", "government"), "remind");
assert.equal(letterWatch("Dear Mr. Lee,\nPlease fix it.", "vendor"), "remind");
assert.equal(letterWatch("Hello,\nPlease fix it."), "remind");
// 称呼是人名：看卡上的对方。
assert.equal(letterWatch("Dear Dana,\nPlease fix it.", "manager"), true);
assert.equal(letterWatch("Dear Dana,\nPlease fix it.", "board"), true);
assert.equal(letterWatch("Dear Dana,\nPlease fix it.", "fellow_directors"), true);
assert.deepEqual(["neighbor", "vendor", "insurer", "government", "collector_or_law_firm", "developer", "buyer_or_seller", "other", undefined].filter((other) => letterWatch("Dear Dana,\nPlease fix it.", other) !== "remind"), []);
// 称呼是人名、给了他自己的话：名字旁边写着董事会或物业的身份才抄送。
const inside = ["The board president Bo has not answered my two emails.", "Bo, our treasurer, keeps the books.", "our manager Bo never replies", "Bo from the management company came by", "Bo (the president) said no", "Our president is Bo.", "Bo is on the board and our secretary is Bo", "I am an owner. I emailed president Bo."];
assert.deepEqual(inside.filter((said) => letterWatch("Hi Bo,\nPlease answer.", "other", said) !== true), []);
const outside = ["Bo, my neighbor, parks there.", "my neighbor Bo", "Bo is a tenant in 4B", "our contractor Bo", "Bo, the roofing contractor", "Bo from the insurance company", "the association's attorney, Bo", "insurance manager Bo called", "Bo has not answered.", "Bo emailed the board", "Our treasurer is Bo. Bo is also my neighbor.", ""];
assert.deepEqual(outside.filter((said) => letterWatch("Hi Bo,\nPlease answer.", "board", said) !== "remind"), []);
assert.equal(letterWatch("Dear Mr. Lee,\nPlease fix it.", "other", "our manager, Mr. Lee, ignores me"), true);
assert.equal(letterWatch("Dear Bo and Dana,\nx", "board", "our president Bo and my neighbor Dana"), "remind");
assert.equal(letterWatch("Hello,\nPlease fix it.", "manager", "nothing"), true);
assert.equal(letterWatch("Dear Sir or Madam,\nx", "board", "nothing"), true);
assert.equal(letterWatch("Dear Neighbor,\nx", "board", "our president Neighbor"), "remind");
assert.equal(letterWatch("Dear Accounting Department,\nPlease correct the ledger.", "manager"), true);
assert.equal(letterWatch("Dear Fire Department,\nPlease inspect.", "manager"), "remind");

// 信里写明的答复日期。
assert.equal(replyBy("Please reply in writing by January 7.", "2026-12-24"), "2027-01-07");
assert.equal(replyBy("Please send me the records by Friday, January 15th, 2027.", "2026-12-24"), "2027-01-15");
assert.equal(replyBy("You fined me and said it is due by January 7.", "2026-12-24"), "");
assert.equal(replyBy("Please reply by December 25.", "2026-12-24"), "");
assert.equal(replyBy("Please reply by June 1.", "2026-12-24"), "");
assert.equal(replyBy("Please reply by February 30.", "2026-12-30"), "");
assert.equal(replyBy("Please reply within 10 days.", "2026-12-24"), "");

// 主题行和信头隔一个空行、没有框：主题框用它，气泡里这一行也一起收掉（2026-12-26 手机走查）。
{
  const reply = "哪一户的？\n\nSubject: Vehicle blocking my driveway\n\nTo: Board of Directors\nFrom: Ana Test\n\nDear Board members,\n\nA truck blocks my driveway. Please reply in writing.\n\nSincerely,\nAna Test";
  const found = ownLetter(reply)!;
  assert.equal(found.subject, "Vehicle blocking my driveway");
  assert.ok(found.body.startsWith("To: Board of Directors"), found.body);
  assert.equal(reply.slice(0, letterAt(reply)![0]), "哪一户的？\n\n");
}
