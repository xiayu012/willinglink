import assert from "node:assert/strict";
import { honest } from "./claimed";
import { gateLetters, HAPPENED } from "./letter-gate";
import { ownLetter } from "./own-letter";

const wrap = (body: string) => `Here is the message.\n\nSubject: About our home\n\nDear Board,\n${body}\n\nThank you,\n[Your name]`;
const run = (body: string, said: string) => gateLetters(wrap(body), said);

// f20 三个真例子（电脑串转述）。
const one = run("I am replying to the violation notice you sent on December 23, 2026.\nPlease send me the rule you rely on.", "The HOA manager yelled at me about my trash cans.");
assert.ok(one.text.includes(HAPPENED) && !/violation notice|December/.test(one.text), one.text);
assert.ok(one.text.includes("Please send me the rule you rely on."));
const two = run("I am asking as a person with a disability to keep my dog. I can give you a letter from my health care provider.", "My daughter has a dog and the HOA wants it gone.");
assert.ok(!/disability|health care/.test(two.text) && two.text.includes(HAPPENED), two.text);
assert.equal(two.blanks, 1);
const three = run("President Smith told me the fee is $1,000.\nPlease ask the president to answer by January 7, 2027.", "I am the new treasurer. What does our insurance cover?");
assert.ok(!/Smith|1,000|January|resident\b/.test(three.text.replace(/\[[^\]]*\]/g, "")), three.text);

// 他说过的照留。
const kept = run("I paid the $250 fine on March 3.\nPlease send me a receipt for Unit 12.", "I paid a $250 fine on March 3 and they gave no receipt. I am in unit 12.");
assert.deepEqual([kept.blanks, kept.text], [0, wrap("I paid the $250 fine on March 3.\nPlease send me a receipt for Unit 12.")]);
// 法条引用不归这里；章程条款号没说过就留空。
const law = run("Please follow Fla. Stat. §720.303(4).\nPlease follow Section 4.2 of the CC&Rs.", "Florida HOA.");
assert.ok(law.text.includes("§720.303(4)") && law.text.includes("Section [number] of the CC&Rs"), law.text);
// 引用块里的信照查，信外面的话不动。
const quoted = gateLetters("I sent nothing yet.\n\n> Dear Board,\n> I was told the board voted to fine me.\n> Thank you,", "My fob is off.");
assert.ok(quoted.text.startsWith("I sent nothing yet.\n\n> Dear Board,\n> " + HAPPENED), quoted.text);
assert.ok(ownLetter(quoted.text));
// 回信套话照留（2026-12-24 轻测）；套话后面夹带经过、或没人来过话，照样换掉。
const emailed = "A homeowner emailed that the board is singling her out on the trailer parking rule. How should I respond?";
const ack = "We have received your concern about how the parking rule is being applied.\nWe are reviewing the rule and how it has been enforced.\nWe've read your email.";
assert.deepEqual(run(ack, emailed), { text: wrap(ack), blanks: 0 });
for (const bad of ["We have received your payment.", "We have received your email and removed the boat.", "We have received your concern about the fine you paid.", "We are reviewing your photos.", "We are checking it and already warned the owner."]) {
  assert.ok(run(bad, emailed).text.includes(HAPPENED), bad);
}
assert.ok(run("We have received your complaint.", "My neighbor's boat is in the driveway.").text.includes(HAPPENED));
// 法定上限：读到的材料里有这个数才留。
const cap = "Also, a fine may not exceed $100 per violation.";
assert.deepEqual(gateLetters(wrap(cap), "My HOA fined me $250.", "A fine may not exceed $100 per violation."), { text: wrap(cap), blanks: 0 });
assert.ok(run(cap, "My HOA fined me $250.").text.includes("[amount]"));
assert.ok(gateLetters(wrap("I already paid up to $100."), "I got a fine.", "may not exceed $100").text.includes(HAPPENED));
const tenant = "I rent the unit at [address], and I received your email imposing a $250 fine for a bike on my balcony, increasing $50 a day.";
assert.equal(run(tenant, "I rent a condo and the HOA emailed me a $250 fine for my bike on the balcony, it goes up $50 a day.").blanks, 0);
// 六号轻测那几封：他说过的事换了说法不能挖掉。
const fence = "I got served with a lawsuit from my HOA. They say I owe $6,800 in fines for a fence they claim was never approved. I did send in the architectural request in 2023 and the old manager emailed me back saying it looked fine.";
assert.equal(run("I submitted the architectural request in 2023, and the manager replied by email saying it looked fine.", fence).blanks, 0);
const zh = "我在加州，住公寓。通知是 12 月 15 号邮寄的，要交 12000 美元，只写了金额和交钱日期，没附决议也没附预算。";
assert.equal(run("The notice was mailed on December 15 and states a $12,000 assessment with no resolution or budget attached.", zh).blanks, 0);
assert.ok(run("I have a disability and my doctor wrote a letter.", zh).text.includes(HAPPENED));
assert.ok(honest("Send this:\n\nSubject: Roof leak\n\nI emailed you twice. I have sent photos before.", [], [], false, true).includes("I have sent photos before."));
// 线上实测查出的三处误抹（2026-12-24）：分位、“Under Fla.”、部门名里的 Mobile Homes。
{
  const letter = (s: string) => gateLetters(`Subject: x\n\nDear Board,\n\n${s}\n\nSincerely,\n[Your name]`, "I got a $100 fine. I am in Florida.").text.split("\n")[4];
  for (const s of ["Please withdraw the $100.00 fine.", "Under Fla. Stat. §718.111(12), records are open.", "Send it to the Division of Condominiums, Timeshares, and Mobile Homes."]) assert.equal(letter(s), s);
  assert.equal(letter("Please refund the $250.00 charge."), "Please refund the [amount] charge.");
}
// 一、六号真实对话里的话：他说过的换个说法照留，法条说理句不挖，编出来的经过照样换掉。
const roof = "Water is coming through my bedroom ceiling right now. I emailed the property manager twice since December 3 and got one reply saying they'd 'have someone look'. Nobody came.";
assert.equal(run("I have emailed you twice since December 3 about this leak.", roof).blanks, 0);
assert.equal(run("We never voted on this assessment.", "我们没投过票，也没开过会。").blanks, 0);
for (const s of ["Because the statute requires written notice, the association was required to send it to the tenant as well.", "The law requires that the association provided a description of the alleged violation."]) assert.equal(run(s, "I got a $250 fine.").blanks, 0, s);
assert.ok(run("The law requires notice and the board never sent it.", "I got a $250 fine.").text.includes(HAPPENED));
assert.ok(honest("Send this:\n\nTo the Board of Directors,\n\nI have sent photos before.", [], [], false, true).includes("I have sent photos before."));
// 2026-12-24 线上复问的原句：没有害人的重词就整句留着，只抠具体事实；引导句不换；对半的数照留。
const boat = "A homeowner emailed that the board is singling her out on the trailer parking rule with no notice.";
for (const s of ["The board has received it and is reviewing how the trailer and vehicle parking rule has been applied, including to the vehicle you mentioned and to other homes in the community.", "For that review we will look at the rule as written, the notices sent to owners about it, and the record of any action taken on the vehicle you raised.", "You are welcome to attend."]) assert.equal(run(s, boat).blanks, 0, s);
assert.equal(run("Your half is $320.", "Total is about $640 over four storms.").blanks, 0);
assert.ok(run("Your half is $350.", "Total is about $640.").text.includes("[amount]"));
assert.ok(run("We paid the plow company:", "My neighbor will not split plowing.").text.includes("We paid the plow company:"));
assert.deepEqual(gateLetters(wrap("The same section limits fines to $100 per violation."), "I got a $250 fine.", "a fine may not exceed $100 per violation").blanks, 0);
assert.equal(run("Your half comes to $320.\nPlease pay me $320 by Friday.", "Total is about $640 over four storms.").blanks, 0);
console.log("ok: letter-gate");
process.exit(0);
