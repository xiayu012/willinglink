import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { citations, footer, onlyRead, readGate, sentences, unread, redoNote } from "./cited";
import { FHA_COMPLAINT } from "./federal-law";
import { talk } from "./brain";
import type { gateway, GatewayMessage } from "./gateway";

// 线上真出过的那一句：条号和期限哪儿都没读到。
const florida = "Don't let them in yet. Fla. Stat. 83.53 requires at least 12 hours' notice, and a note on the door doesn't count. Ask them for a time that works for you.";
assert.deepEqual(unread(florida, "They left a note saying the adjuster comes Friday with a locksmith. Florida."), ["Fla. Stat. 83.53", "12 hours"]);
const held = onlyRead(florida, "");
assert.equal(held, `Don't let them in yet. The statute requires advance notice, and a note on the door doesn't count. Ask them for a time that works for you.\n\n${footer(false, true, true)}`);
assert.equal(onlyRead("佛州租客法 83.53 要求至少提前 12 小时通知。先别开门。", ""), `佛州租客法 相关条文 要求至少提前通知。先别开门。\n\n${footer(true, true, true)}`);
// 正常一：读到过的条文原样通过（材料写法不同也认：带款项、用文字写数字、网址里的前导零）。
const read1 = 'F.S. § 83.53(2): "reasonable notice" means at least twenty-four (24) hours. https://x.gov/0083/Sections/0083.53.html';
const good1 = "Under Fla. Stat. § 83.53(2) your landlord must give at least 24 hours' notice before entry.";
assert.equal(onlyRead(good1, read1), good1);
assert.equal(onlyRead("根据第 83.53 条，房东必须提前 24 小时通知。", read1), "根据第 83.53 条，房东必须提前 24 小时通知。");
// 正常二：信里写过的条号和期限；对方自己说的天数；没有法律意味的时间。
const read2 = "Under Tex. Prop. Code § 209.006 the association must give notice. You have 30 days to ask for a hearing. It has been 70 days since I applied.";
const good2 = "Your letter is ready. Section 209.006 gives you a 30-day window to ask for a hearing, so send it today. It has been 70 days.\nPlease ask them to answer within 14 days.";
assert.equal(onlyRead(good2, read2), good2);
// 信里“自本信起 10 天内请回复”是我们定的日子；摘别的期限时 “of this letter” 一起带走。
// 整句拿掉时，靠它才读得通的下一句一起走；下一句自己读得通的留着，横杠也还给它。
const cutLine = (next: string) => onlyRead(`Two things\n- Under a the five days version of the statute the notice must come first. ${next}\n- Call the board.`, "");
assert.ok(!/version/.test(cutLine("Confirm which version applies before you cite it.")) && cutLine("Confirm which version applies before you cite it.").includes("- Call the board."));
assert.ok(cutLine("Owners can still call a meeting.").startsWith("Two things\n- Owners can still call a meeting.\n- Call the board."));
const within = "Within 10 days of this letter, please send me the written notice.";
assert.equal(onlyRead(within, ""), within);
assert.equal(onlyRead("Within 10 days of the date of this letter, I request the written notice.", ""), "Within 10 days of the date of this letter, I request the written notice.");
assert.ok(onlyRead("The law requires them to answer within 10 days of the date of this letter.", "").startsWith("The law requires them to answer.\n"));
for (const t of ["Section 8 tenants and zip code 33101 are fine.", "That is $83.53 on your ledger.", "I paid on March 3 and waited two weeks."]) assert.equal(onlyRead(t, ""), t);
// 不许把相近的号当成读到了。
for (const near of ["§ 183.53", "§ 83.535", "§ 83.5"]) assert.equal(unread("See § 83.53.", near).length, 1);
assert.deepEqual(citations("See 765 ILCS 160/1-30 and RSA 356-B:40.").map((r) => r.num), ["160/1-30", "356-B:40"]);
assert.equal(sentences(florida).join(""), florida);
assert.equal(sentences(florida).length, 3);

// 泳池种族歧视题（2026-12-23）：读功能带出 §3610 原句后，一年期限和条号放行；没读到就只摘期限，话留着。
const fha = JSON.stringify({ federalLaw: FHA_COMPLAINT });
const hud = "This may be race discrimination under the federal Fair Housing Act (42 U.S.C. § 3610). File with HUD within one year of the incident.";
assert.equal(onlyRead(hud, fha), hud);
const zhHud = "这可能是种族歧视。一年内可以向 HUD 投诉。";
assert.equal(onlyRead(zhHud, fha), zhHud);
assert.equal(onlyRead("法律规定要在一年内向 HUD 投诉。", ""), `法律规定要向 HUD 投诉。\n\n${footer(true, false, true)}`);
assert.equal(onlyRead("This may be discrimination. You must file with HUD within one year of the incident.", ""), `This may be discrimination. You must file with HUD.\n\n${footer(false, false, true)}`);
// 带没读过的节号的句子只丢节号，不丢意思。
assert.equal(onlyRead("Locking out only some owners may be unfair treatment (Fla. Stat. § 720.999). Keep a log.", ""), `Locking out only some owners may be unfair treatment. Keep a log.\n\n${footer(false, true, false)}`);
assert.equal(onlyRead("Section 720.999 bars singling out some owners.", ""), `The statute bars singling out some owners.\n\n${footer(false, true, false)}`);
assert.equal(onlyRead("Write to the board and ask for a hearing within 10 days of the notice.", ""), `Write to the board and ask for a hearing.\n\n${footer(false, false, true)}`);
assert.equal(onlyRead("You have 30 days to ask for a hearing before the fine can stand.", ""), `You have a set time to ask for a hearing before the fine can stand.\n\n${footer(false, false, true)}`);
assert.equal(onlyRead("Your landlord must give you notice, usually at least 12 hours.", ""), `Your landlord must give you notice.\n\n${footer(false, false, true)}`);
// 德州那例：我们读过的期限原样过（下面整条路里再走一遍）。
const texasRead = "Deadline to ask for the hearing (Tex. Prop. Code §82.102(d)): 30 days after the notice.";
const texasSaid = "Texas law gives you a right to a hearing before a fine can stand. You have 30 days after the notice to ask for it.";
assert.equal(onlyRead(texasSaid, texasRead), texasSaid);
// 法律名字、权利大意、能去哪个部门投诉，不带条号天数的一律放行。
for (const t of ["The Fair Housing Act and the ADA may protect you, and you can file a complaint with HUD or your state's civil rights agency.", "Under Florida's condo act the association must give notice before entering."]) assert.equal(onlyRead(t, ""), t);

// 边写边给人看的那一路：过不了的那句一个字都不放出去。
let shown = "";
const gate = readGate((p) => { shown += p; }, () => "");
for (const c of florida) gate.push(c);
gate.flush();
assert.equal(shown, "Don't let them in yet.");

// 整条路：它没查就引条文，发出去的和记进会话的都换掉；查过条文的原样发。
const script = (...replies: Partial<GatewayMessage>[]): typeof gateway => async ({ onText }) => {
  const m = { role: "assistant" as const, content: null, ...replies.shift() };
  if (m.content) onText?.(m.content);
  return { usd: 0, message: m };
};
(async () => {
  let heard = "";
  const bad = await talk(undefined, "I rent in Florida. A note on my door says an adjuster comes Friday with a locksmith.", { onText: (p) => { heard += p; }, call: script({ content: florida }) });
  assert.equal(bad?.text, held);
  assert.doesNotMatch(heard, /83\.53|12 hours/);
  assert.doesNotMatch(JSON.stringify(bad?.state.messages), /83\.53|12 hours/);
  const tow = { id: "c1", type: "function" as const, function: { name: "draft_letter", arguments: JSON.stringify({ id: "tow-notice", facts: { state: "Texas", amount: "$480" } }) } };
  const written = await talk(undefined, "They towed my car in Texas, $480", { call: script({ tool_calls: [tow] }, { content: "Ready." }) });
  const cite = written!.drafts[0].body!.match(/§\s?[\d.]+\d/)![0];
  const quoting = `Your letter is ready. It relies on ${cite}.`;
  const again = await talk(written!.state, "What law is that?", { call: script({ content: quoting }) });
  assert.equal(again?.text, quoting);
  // 德州公寓垃圾桶罚款：30 天在我们自己的罚款功能里早读过原文，车里有这个功能就算读到，不许拦。
  const texas = "Texas law gives you a right to a hearing before a fine can stand. You have 30 days after the notice to ask for it (Tex. Prop. Code §82.102(d)).";
  const fine = await talk(undefined, "Texas condo. I was fined $200 for my trash can and there was no hearing. What do I do?", { engine: (async (a: { use: (n: string, x: object) => Promise<unknown> }) => { await a.use("offer_feature", { id: "fine-dispute" }); return { text: texas, usd: 0 }; }) as never });
  assert.equal(fine?.text, texas);
  console.log("cited ok");
})();

// 拦下时先打回重答一次（2026-12-24 jimmy 批了那一句）；重答后还有才摘掉。
(async () => {
  const bad = "Florida law requires at least 12 hours notice (Fla. Stat. § 83.53).";
  const note = "[From our system] The reply you just wrote was not sent: these were not in anything you read in this turn: Fla. Stat. § 83.53, 12 hours.";
  const ask = "Can the adjuster bring a locksmith into my rental?";
  // 老循环：第二版干净就原样发，打回的那版和那句话都不记进会话。
  const seen: string[] = [];
  const fixed = await talk(undefined, ask, { call: (async (a: { messages: { content?: string | null }[] }) => { seen.push(String(a.messages.at(-1)?.content)); return { message: { role: "assistant", content: seen.length === 1 ? bad : "Ask for written notice first." }, usd: 0 }; }) as never });
  assert.equal(seen.length, 2);
  assert.equal(seen[1], note);
  assert.equal(fixed?.text, "Ask for written notice first.");
  assert.ok(!JSON.stringify(fixed?.state.messages).includes("From our system] The reply") && !JSON.stringify(fixed?.state.messages).includes("83.53"));
  // 重答后还有：只打回一次，然后摘掉。
  let calls = 0;
  const still = await talk(undefined, ask, { call: (async () => { calls++; return { message: { role: "assistant", content: bad }, usd: 0 }; }) as never });
  assert.equal(calls, 2);
  assert.ok(!still!.text.includes("83.53") && still!.text.includes(footer(false, true, true)));
  // 引擎那一路：另叫一次重答，带着这一轮查到的东西和打回的那一句，不带被打回的那版。
  let sentBack: { content?: string | null }[] = [];
  const engine = (async (a: { use: (n: string, x: object) => Promise<unknown> }) => { await a.use("state_office", { state: "Florida" }); return { text: bad, usd: 0, timing: {} }; }) as never;
  const redone = await talk(undefined, `I rent in Florida. ${ask}`, { engine, call: (async (a: { messages: { content?: string | null }[] }) => { sentBack = a.messages; return { message: { role: "assistant", content: "Ask for written notice first." }, usd: 0 }; }) as never });
  assert.equal(sentBack.at(-1)?.content, note);
  assert.equal(sentBack.length, 4);
  assert.ok(!JSON.stringify(sentBack).includes(bad));
  assert.equal(redone?.text, "Ask for written notice first.");
  assert.equal(redone?.redone, true);
  // 信里自己定的答复日子不是法条期限（2026-12-26 草坪案）；说成法律的照旧查。
{
  const turn = "Your reminder is set: the three business days you gave the Board have passed since the notice.\n\nPlease reply by email within three business days, because the deadline is short.";
  assert.deepEqual(unread(turn, "x"), []);
  assert.equal(onlyRead(turn, "x"), turn);
  assert.deepEqual(unread("Please confirm the law gives me 21 days of notice.", "x"), ["21 days"]);
  assert.deepEqual(unread("Please follow § 720.399 within 9 days.", "x").length, 2);
  assert.deepEqual(unread("The board must give 21 days of notice.", "x"), ["21 days"]);
}
console.log("redo ok");
})();
// 换词换出的病句（2026-12-27 线上回话）：他说过的期限任何写法都算读过；换的时候连冠词、法典名一起换。
{
  const said = "I have been waiting 4+ months.";
  for (const t of ["Your 4-month waits are your strongest ground under the notice rule.", "You have waited 4 months, and the law requires a reply.", "The four months you waited must count."]) assert.equal(onlyRead(t, said), t);
  const cut = (t: string) => onlyRead(t, "").split("\n\n")[0];
  assert.equal(cut("Your 4-month waits are your strongest ground under the notice rule."), "Your waits are your strongest ground under the notice rule.");
  assert.equal(cut("The law sets the deadline, so the 30 days is your request."), "The law sets the deadline, so the set time is your request.");
  assert.equal(cut("Check the bylaws and 765 ILCS 605/18."), "Check the bylaws and the statute.");
  assert.equal(cut("Cite Transportation Code § 545.302."), "Cite the statute.");
  assert.ok(!cut("Read § 720.999 and also Section 720.999 of the Property Code.").includes("720"));
  // 信里我们自己提的日子（“I would appreciate …”也算），回话里照说；没提过的，换完不知所云，整句不要。
  const talk = "The statute sets no response deadline, so the 14 days is your request, not a legal requirement.";
  const both = `${talk} Keep a copy.\n\nI would appreciate a written reply within 14 days.`;
  assert.equal(onlyRead(both, ""), both);
  assert.equal(cut(`${talk} Keep a copy.`), "Keep a copy.");
  // 没读到的期限照样不给看。
  assert.ok(!onlyRead("You must file within 45 days. Keep the notice.", said).includes("45"));
}

// 挨着的几个换掉后只说一次。
for (const s of ["The notice rules in Tex. Prop. Code § 209.006 and Tex. Prop. Code § 209.007 require it.", "Ask about § 209.006, § 209.007, and § 209.008 today."]) assert.doesNotMatch(onlyRead(s, "nothing"), /the statute\s*,?\s*(and\s+)?the statute/i);
assert.ok(onlyRead("Please see Chapter 2308 and 209 citations before you pay.", "nothing").startsWith("Please see the statute before you pay."));
