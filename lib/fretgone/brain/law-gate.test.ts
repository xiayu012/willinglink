import assert from "node:assert/strict";
import { markCases } from "./case-law";
import { unread } from "./cited";
import { dropUnreadLaw, originalEntries } from "./letter-law";

// 线上第 4 个：密苏里的人问，回话把弗吉尼亚最高法院的 Foley v. Harris 当密苏里的引了两次。
const said = "密苏里法院说过限制要写得清楚。见 *Foley v. Harris*（1982）。另外 Foley v. Harris 也支持您。";
const va = markCases(said, () => `{"found":"Foley v. Harris, 223 Va. 20, 286 S.E.2d 186 (1982): restrictive covenants"}`, "missouri");
assert.match(va, /（1982）（这是弗吉尼亚州的判例，只作参考）/);
assert.equal(va.match(/只作参考/g)!.length, 1);
assert.equal(markCases(va, () => "Foley v. Harris, 223 Va. 20", "missouri"), va);
// 打开的网页标着法院
assert.match(markCases("See Foley v. Harris (1982).", () => "https://law.justia.com/x\nFoley v. Harris\nSupreme Court of Virginia", "missouri"), /\(1982\) \(a Virginia case, for reference only\)\./);
// 本州的判例不动；认不出的照实说；不知道他在哪州就不动
assert.equal(markCases("见 Foley v. Harris（1982）。", () => "Foley v. Harris, 223 Va. 20", "virginia"), "见 Foley v. Harris（1982）。");
assert.match(markCases("见 Foley v. Harris（1982）。", () => "", "missouri"), /哪个州的我没核实/);
assert.equal(markCases(said, () => "", undefined), said);
// 联邦法院看它按哪州的法
assert.equal(markCases("See Doe v. Roe (E.D. Mo. 2001).", () => "", "missouri"), "See Doe v. Roe (E.D. Mo. 2001).");
assert.match(markCases("See Doe v. Roe (E.D. Va. 2001).", () => "", "missouri"), /federal case applying Virginia law/);

// 线上第 6 个：回话自己说 46:8B-15(e) 的 9 倍上限来自没核实的网页，信里照样写了。
const reply = "9 倍上限这条来自网页，46:8B-15(e) 我还没核实。\n\nDear Manager,\n\nI paid a $700 fee at closing.\nUnder N.J.S.A. 46:8B-15(e), such a fee may not exceed nine times the monthly assessment. That cap applies here. Please send me the document that authorizes it.\n\nSincerely,\nAlex";
const gated = dropUnreadLaw(reply, () => "a blog: N.J.S.A. 46:8B-15(e) caps fees");
assert.deepEqual(gated.dropped, ["46:8B-15"]);
assert.ok(!/nine times|cap applies/.test(gated.text));
assert.match(gated.text, /I paid a \$700 fee at closing\.\nPlease send me the document/);
assert.match(gated.text, /46:8B-15\(e\) 我还没核实/);
// 没说没核实、但原文里没有（只在搜网摘要里）
assert.deepEqual(dropUnreadLaw(reply.replace(/^.*\n\n/, ""), () => "").dropped, ["46:8B-15"]);
// 读到了原文、也没人怀疑：原样
const clean = reply.replace(/^.*\n\n/, "");
assert.equal(dropUnreadLaw(clean, () => "N.J.S.A. 46:8B-15 (e) ...").text, clean);
// 只怀疑其中一款：引别的款的照留，引那一款的拿掉
const records = "I could not confirm the notice rules in §209.005(p).\n\nDear Board,\n\nUnder §209.005(c), please send the records. Under §209.005(p), this is notice.\n\nSincerely,\nAlex";
const partly = dropUnreadLaw(records, () => "Sec. 209.005. (c) records (p) notice").text;
assert.ok(partly.includes("please send the records") && !partly.includes("this is notice"), partly);
// 法条写第几个工作日，回话写几个工作日，是同一个期限
assert.deepEqual(unread("The law requires them to answer within 15 business days.", "not later than the 15th business day after"), []);
assert.deepEqual(unread("The law requires them to answer within 16 business days.", "not later than the 15th business day after"), ["16 business days"]);
// 卷宗里“查到的事实”不算原文
assert.deepEqual(originalEntries(["Found:\n- 46:8B-15(e)", "https://x.gov/a\ntext"]), ["https://x.gov/a\ntext"]);

// 整条链：条号只在上一轮归纳的要点里，信里那句不出去。
import("./brain").then(async ({ talk }) => {
  const letter = "Here is the letter.\n\nDear Manager,\n\nUnder N.J.S.A. 46:8B-15(e), the fee may not exceed nine times the monthly assessment. Please send me the authority for it.\n\nSincerely,\nAlex";
  const got = await talk(undefined, "New Jersey: they charged me $700 at closing", { channel: "web", natural: true, known: ["Found:\n- N.J.S.A. 46:8B-15(e) caps the fee at nine times"], call: async () => ({ usd: 0, message: { role: "assistant", content: letter } }) });
  assert.ok(got && !/nine times/.test(got.text), got?.text);
  assert.match(got.text, /^I left out of the letter/);
});
