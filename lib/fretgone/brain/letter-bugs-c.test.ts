import assert from "node:assert/strict";
import { gateLetters, renumber } from "./letter-gate";
import { dropUnreadLaw } from "./letter-law";
import { reword, shorten } from "./letter-shorten";

const letter = (body: string) => `Here is the letter.\n\nDear Board,\n\n${body}\n\nSincerely,\n[Your name]`;
const now = new Date("2026-12-27T20:00:00Z");
const fill = () => "January 10, 2027";

// 1. 日期按日子比。
for (const [said, written] of [["they raised it on 1/1/22", "January 1, 2022"], ["on Jan 1st 2022", "1/1/2022"], ["on 2022-01-01", "1 January 2022"], ["I sent it today", "December 27, 2026"]])
  assert.match(gateLetters(letter(`The fee started on ${written}.`), said, "", new Set(), said, now).text, new RegExp(written), said);
assert.match(gateLetters(letter("It started on January 2, 2022."), "on 1/1/22", "", new Set(), "on 1/1/22", now, () => true).text, /\[date\]/);

// 2. [address] 不一律写成 my home。
const short = (s: string) => shorten(`Dear Board,\n\n${s}\n\nSincerely,\nJane Doe`, fill, now);
assert.match(short("I am an owner at [address]."), /I am an owner\./);
assert.doesNotMatch(short("I am writing about rule violations at [address]."), /my home|\[address\]/);
assert.doesNotMatch(short("Property: [address]\nPlease reply."), /Property|my home/);
assert.match(short("I have a leak at [your address]."), /at my home/);

// 3. 有地方签名。
assert.match(shorten("Dear Board,\n\nPlease reply.\n\nSincerely, Owner", fill, now), /Sincerely,\n\[Your name and unit\]$/);
assert.match(shorten("Dear Board,\n\nPlease reply.\n\nSincerely,\nA homeowner in the community", fill, now), /Sincerely,\n\[Your name and unit\]$/);
assert.match(shorten("Dear Board,\n\nPlease reply.", fill, now), /\[Your name and unit\]$/);
assert.match(shorten("Dear Board,\n\nPlease reply.\n\nSincerely,\nBoard President", fill, now), /\[Your name\]\nBoard President$/);

// 4、5. 靠着被删那句的话一起走，编号接上。
const law = dropUnreadLaw(letter("1. Under Tex. Prop. Code § 202.999 you may not. That rule is strict.\n\n2. I have not confirmed the section number or any exceptions.\n\n3. Please pull the plat.\n\n4. Please reply."), () => "").text;
assert.doesNotMatch(law, /202\.999|That rule|not confirmed/);
assert.match(law, /1\. Please pull the plat\.\n\n2\. Please reply\./);
assert.equal(renumber("(a) x\n(b) y\n(d) z"), "(a) x\n(b) y\n(c) z");
assert.doesNotMatch(dropUnreadLaw(letter("We did not verify that statute. Please reply."), () => "").text, /verify/);
console.log("letter-bugs-c ok");

// 小清单套在大清单里：删过句子以后，外面那层的号不乱。
{
  const nested = "1. A\n   1. x\n   2. y\n   3. z\n2. B\n4. D";
  assert.equal(renumber(nested), "1. A\n   1. x\n   2. y\n   3. z\n2. B\n3. D");
}

// “I would like a written response by [date]” 也是请对方答复，代码填 14 天后（2026-12-27 路州车位帖留了个空，还叫他自己填）。
assert.equal(shorten("Dear Board,\n\nI would like a written response by [date].\n\nSincerely,\n[Your name]", (days) => `in ${days} days`).includes("response by in 14 days."), true);

// 记录起止日期不用他填；抬头栏名字后面不写 my home（2026-12-27 斧头案那封信）。
const asked = shorten("To the Board:\n\nOwner: [Your full name], [Your address]\n\nPlease send the minutes, from [date] to the date of this request, and any notices.\n\nSincerely,\n[Your name]", (days) => `in ${days} days`);
assert.ok(!asked.includes("my home"), asked);
assert.ok(!reword(asked).includes("[date]") && reword(asked).includes("the minutes to date, and any notices"), reword(asked));
