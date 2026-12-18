import assert from "node:assert/strict";
import { chat } from "./assistant";
import { clean, decodeForm, encodeForm, formById, formTurn, stating, type Extract } from "./form-chat";

const tow = formById("tow-notice")!;

// 字段收拾：类型、枚举、长度
assert.deepEqual(clean(tow, { state: "Florida", noSign: true, noNotice: false, when: " Dec 10 ", bogus: "x", amount: "" }), { state: "Florida", noSign: true, when: "Dec 10" });
assert.deepEqual(clean(tow, { state: "Atlantis" }), {});
// 名字、金额等字符串必须出现在用户说过的话里
assert.deepEqual(stating(tow, { amount: "$480", name: "Zed", company: "Fast Tow", when: "last week" }, "They charged me $480 and Fast Tow took it"), { amount: "$480", company: "Fast Tow", when: "last week" });
// 状态往返、坏输入
assert.deepEqual(decodeForm(encodeForm("tow-notice", { state: "Texas" })), { id: "tow-notice", values: { state: "Texas" } });
assert.equal(decodeForm("fgf1.not-base64-json"), null);
assert.equal(decodeForm(encodeForm("nope" as never, {})), null);
assert.equal(decodeForm(undefined), null);

async function main() {
  // 缺必填就问一句，不出信
  const none: Extract = async () => ({});
  const t1 = await formTurn(tow, "my car was towed", {}, none);
  assert.equal(t1.done, false);
  assert.match(t1.text, /^(Here is what we will do: .*)?Which state is the home in\?$/);

  // 补上州，出信，信来自功能原来的写信函数；金额在话里出现过才保留
  const ex: Extract = async (_f, m): Promise<Record<string, string>> => (/California/.test(m) ? { state: "California", amount: "$480", when: "December 10" } : {});
  const t2 = await formTurn(tow, "California, they charged me $480 on December 10", { }, ex);
  assert.equal(t2.done, true);
  assert.match(t2.text, /Vehicle Code §22658\(a\)/);
  assert.match(t2.text, /I paid \$480 to get it back/);
  assert.ok(t2.mailto?.startsWith("mailto:?subject="), "默认不抄送、不带标签");
  assert.ok(!/contact@fretgone/.test(t2.text));
  process.env.FRETGONE_ESCALATION = "1";
  const watched = await formTurn(tow, "California, they charged me $480 on December 10", {}, ex);
  assert.ok(watched.mailto?.startsWith("mailto:?cc=contact%40fretgone.com&subject="));
  assert.match(decodeURIComponent(watched.mailto || ""), /\[FG-ES-[a-z0-9]{8}\]/);
  assert.match(watched.text, /copy contact@fretgone\.com/);
  delete process.env.FRETGONE_ESCALATION;
  // 再补名字：信更新
  const ex2: Extract = async () => ({ name: "Ana" });
  const v = decodeForm(t2.contextId)!.values;
  const t3 = await formTurn(tow, "My name is Ana", v, ex2);
  assert.match(t3.text, /\n\nAna\n?/);
  assert.match(t3.text, /Tell me anything to add or change/);

  // 会费：缺 kind 要问
  const assess = formById("assessment-increase")!;
  const a1 = await formTurn(assess, "dues went up", { state: "California" }, none);
  assert.equal(a1.text, "Did your regular dues go up, or is it a special assessment?");
  const a2 = await formTurn(assess, "regular, 300 to 390 a month", { state: "California", kind: "regular" }, async () => ({ oldAmount: "300", newAmount: "390", period: "month" }));
  assert.match(a2.text, /from \$300 to \$390 per month, which is 30%/);

  // 自由写信：第一句话就是情况；模型写信失败时给出错误句子、不崩
  const free = formById("free-letter")!;
  const f1 = await formTurn(free, "The board denied my request for a hearing last week and nobody told me why. I want a reason.", {}, none);
  assert.equal(f1.done, false); // 写信要调模型，测试里没有 key，失败要被接住
  assert.ok(f1.text.length > 5);

  // 通过 chat 走完整一轮：没有 key 的环境里，模型路由退回关键词，聊天进入拖车问答
  const think = async () => ({ intent: "open_feature" as const, feature: "tow-notice" as const, facts: {} });
  const c1 = await chat({ text: "the HOA towed my car" }, { think, extract: none });
  assert.match(c1.text, /^(Here is what we will do: .*)?Which state is the home in\?$/);
  assert.ok(decodeForm(c1.contextId));
  const think2 = async () => ({ intent: "other" as const, facts: {} });
  const c2 = await chat({ text: "Texas", contextId: c1.contextId }, { think: think2, extract: async () => ({ state: "Texas" }) });
  assert.match(c2.text, /Here is your letter/);
  assert.match(c2.text, /Occupations Code chapter 2308/);
  assert.equal(c2.actions[0].type, "mailto");
  // 第一次进表单：先把交易说清楚；表单已经在进行就不再重复；中文提问用中文说
  assert.match(c1.text, /^Here is what we will do: you answer a few short questions/);
  assert.doesNotMatch(c2.text, /Here is what we will do/);
  const zh = await chat({ text: "我的车被HOA拖走了" }, { think, extract: none });
  assert.match(zh.text, /^先说清楚我们要做的事/);
  // 聊天问清、信出来：功能页接得住的（业主一起办）同时打开并填好；其它功能不带 fill
  assert.equal(c2.fill, undefined);
  const gaThink = async () => ({ intent: "open_feature" as const, feature: "group-action" as const, facts: {} });
  const g1 = await chat({ text: "we want to dissolve the hoa" }, { think: gaThink, extract: none });
  assert.equal(g1.fill, undefined);
  const g2 = await chat({ text: "dissolve it, write to the other owners", contextId: g1.contextId }, { think: gaThink, extract: async () => ({ goal: "dissolve", audience: "owners", why: "the declaration is out of date" }) });
  assert.equal(g2.actions[0]?.type, "mailto");
  assert.deepEqual(g2.fill, { feature: "group-action", values: { goal: "dissolve", audience: "owners", why: "the declaration is out of date" } });
  assert.equal(g2.go?.href, "/#group-action-preview");
  // 说 send：直接打开邮箱
  const c3 = await chat({ text: "send it", contextId: c2.contextId }, { think: think2, extract: none });
  assert.equal(c3.go?.type, "mailto");
  // 模型只是聊天、没选功能时，关键词能认出的问答功能照样进入问答
  const chatty = await chat({ text: "The HOA towed my car from the visitor lot last week" }, { think: async () => ({ intent: "other" as const, facts: {}, reply: "I can help with that." }), extract: none });
  assert.match(chatty.text, /^(Here is what we will do: .*)?Which state is the home in\?$/);
  const generic = await chat({ text: "The HOA towed my car from the visitor lot last week" }, { think: async () => ({ intent: "letter" as const, facts: {} }), extract: none });
  assert.match(generic.text, /^(Here is what we will do: .*)?Which state is the home in\?$/);
  assert.equal(decodeForm(generic.contextId)?.id, "tow-notice");
  // 模型什么都往自由写信送：关键词认得出具体功能就走具体功能
  const toFree = async () => ({ intent: "open_feature" as const, feature: "free-letter" as const, facts: {} });
  const noisy = await chat({ text: "My upstairs neighbor plays loud music and stomps after 11pm and I want the board to deal with it" }, { think: toFree, extract: none });
  assert.equal(decodeForm(noisy.contextId)?.id, "neighbor-rules");
  // 已经在自由写信里，说起出租：转去出租问答；在拖车里模型又选自由写信：不算转走
  const f0 = await chat({ text: "The board denied my request for a hearing last week and nobody told me why" }, { think: toFree, extract: none });
  assert.equal(decodeForm(f0.contextId)?.id, "free-letter");
  const sw = await chat({ text: "I also want to rent out my condo but there is a rental cap" }, { think: toFree, extract: none, ...{} });
  assert.equal(decodeForm(sw.contextId)?.id, "rental-request");
  const stay = await chat({ text: "They charged me a lot", contextId: c2.contextId }, { think: toFree, extract: none });
  assert.equal(decodeForm(stay.contextId)?.id, "tow-notice");
  // 转去别的事（价格）就放下这份
  const thinkPrice = async () => ({ intent: "price" as const, facts: {} });
  const c4 = await chat({ text: "how much does this cost", contextId: c2.contextId }, { think: thinkPrice, extract: none });
  assert.equal(c4.intent, "price");
  assert.equal(decodeForm(c4.contextId), null);
  // 没有新信息就不重打整封信；有新信息才更新
  const same = await formTurn(tow, "thanks", decodeForm(t2.contextId)!.values, none);
  assert.match(same.text, /^Your letter is above/);
  assert.ok(!same.text.includes("Vehicle Code"));
  // 其余五个功能：问到该问的，出信走原来的函数
  const rent = formById("rental-request")!;
  const r1 = await formTurn(rent, "I want to rent my condo", {}, none);
  assert.match(r1.text, /^(Here is what we will do: .*)?Which state is the home in\?$/);
  const r2 = await formTurn(rent, "California", {}, async () => ({ state: "California", acquired: "March 2021" }));
  assert.match(r2.text, /§4740\(a\)/);
  const nb = await formTurn(formById("neighbor-rules")!, "The neighbor above is loud at night", { state: "Florida" }, none);
  assert.match(nb.text, /What is the neighbor doing/);
  const nb2 = await formTurn(formById("neighbor-rules")!, "noise", { state: "Florida" }, async () => ({ problem: "noise", when: "after 11pm" }));
  assert.match(nb2.text, /Here is your letter/);
  const sale = await formTurn(formById("resale-docs")!, "Illinois condo", {}, async () => ({ state: "Illinois", condo: true }));
  assert.match(sale.text, /765 ILCS 605\/22\.1\(b\)/);
  const auth = await formTurn(formById("authority-request")!, "do I have to pay this HOA", {}, none); // 没有必填字段：直接出信
  assert.equal(auth.done, true);
  const conf = await formTurn(formById("conflict-notice")!, "the roof contract", {}, none);
  assert.equal(conf.text, "Who is connected to the contractor or vendor, and how?");
  const conf2 = await formTurn(formById("conflict-notice")!, "the president's brother owns it", {}, async () => ({ connection: "the president's brother owns the roofing company", vendor: "Acme Roofing" }));
  assert.equal(conf2.done, true); // vendor 没在用户原话里，丢掉，不影响出信
  const leak = formById("neighbor-leak")!;
  const l1 = await formTurn(leak, "water is coming from the unit above", {}, none);
  assert.match(l1.text, /What are you seeing/);
  const l2 = await formTurn(leak, "brown stains on the bathroom ceiling since Monday, unit 4B", {}, async () => ({ symptoms: "brown stains on the bathroom ceiling", unit: "4B", firstNoticed: "Monday" }));
  assert.equal(l2.done, true);
  assert.match(l2.text, /4B/);
  const rep = formById("repair")!;
  const p1 = await formTurn(rep, "the HOA has to fix the roof", {}, none);
  assert.equal(p1.text, "What needs to be repaired, and where?");
  const nl = formById("neighbor-letter")!;
  const n1 = await formTurn(nl, "I want to talk to my neighbor", {}, none);
  assert.match(n1.text, /What is going on/);
  const n2 = await formTurn(nl, "the music after 11pm", {}, async () => ({ problem: "noise", when: "after 11pm" }));
  assert.equal(n2.done, true);
  assert.match(n2.text, /Tell me a good time to talk/);
  const om = formById("open-meetings")!;
  const o1 = await formTurn(om, "the board never holds meetings", {}, none);
  assert.match(o1.text, /^(Here is what we will do: .*)?Which state is the home in\?$/);
  const o2 = await formTurn(om, "California", {}, async () => ({ state: "California", problems: ["none", "minutes"] }));
  assert.match(o2.text, /§4920\(a\) and \(d\)/);
  const uw = formById("unauthorized-work")!;
  const w1 = await formTurn(uw, "someone did something to my yard", {}, none);
  assert.equal(w1.text, "What was done to your property, and where?");
  const w2 = await formTurn(uw, "they cut down my fence", {}, async () => ({ what: "they cut down my fence", who: "the board president" }));
  assert.equal(w2.done, true);
  assert.match(w2.text, /I did not give permission/);
  const rs = formById("reserve-study")!;
  const rsT = await formTurn(rs, "California", {}, async () => ({ state: "California", problems: ["study"] }));
  assert.match(rsT.text, /§5550\(a\)/);
  const be = formById("board-election")!;
  const beT = await formTurn(be, "California", {}, async () => ({ state: "California", problems: ["notice"] }));
  assert.match(beT.text, /§5115/);
  const ga = formById("group-action")!;
  const gaT = await formTurn(ga, "write to a lawyer, we want to dissolve it", {}, async () => ({ goal: "dissolve", audience: "lawyer" }));
  assert.match(gaT.text, /on behalf of a group of owners/);
  const gj = await formTurn(ga, "joint letter to the board asking them to fix the gate", {}, async () => ({ goal: "request", audience: "board", ask: "fix the gate" }));
  assert.match(gj.text, /Together we ask the board to fix the gate/);
  const dt = formById("developer-turnover")!;
  const dtT = await formTurn(dt, "developer still controls it", {}, async () => ({ problems: ["control"] }));
  assert.match(dtT.text, /hand the association over to the owners/);
  const ee = formById("equal-enforcement")!;
  const eeT = await formTurn(ee, "they fined me for trash cans but others do it too", {}, async () => ({ cited: "my trash cans", others: "other homes on my street" }));
  assert.match(eeT.text, /how this rule is being enforced/);
  const sp = formById("street-parking")!;
  const spT = await formTurn(sp, "fined for parking on Maple Lane", {}, async () => ({ street: "Maple Lane" }));
  assert.match(spT.text, /parking on Maple Lane/);
  const ac = formById("access-cutoff")!;
  const acT = await formTurn(ac, "my gate fob was disabled", {}, async () => ({ what: ["door"], reason: "my account is behind" }));
  assert.match(acT.text, /restore the access I need/);
  const po = formById("project-oversight")!;
  const poT = await formTurn(po, "a roof replacement costing $900,000", {}, async () => ({ project: "roof replacement", cost: "$900,000" }));
  assert.match(poT.text, /the roof replacement the association is planning/);
  const rv = formById("rules-vote")!;
  const rvT = await formTurn(rv, "the new pet limit, no vote", {}, async () => ({ rule: "the new pet limit", problems: ["novote"] }));
  assert.match(rvT.text, /how the new pet limit was adopted/);
  const pl = await formTurn(ga, "poll the owners", {}, async () => ({ goal: "poll", audience: "owners", ask: "Should we repaint the clubhouse" }));
  assert.match(pl.text, /ask all owners one question: Should we repaint the clubhouse\?/);
  const bd = formById("board-dues-notice")!;
  const bdT = await formTurn(bd, "an owner in unit 5 owes $1800 for the last year", {}, async () => ({ unit: "unit 5", amount: "1800", period: "the last year" }));
  assert.match(bdT.text, /\$1,800 in unpaid assessments for the last year/);
  const prevEs = process.env.FRETGONE_ESCALATION;
  process.env.FRETGONE_ESCALATION = "1";
  const inv = await formTurn(ga, "invite my neighbors to look into dissolving the hoa", {}, async () => ({ goal: "dissolve", audience: "owners" }));
  assert.ok(inv.mailto && !/FG-ES|FG-GA/.test(decodeURIComponent(inv.mailto)), "invitation to neighbors has no board-escalation tag while the tally is off");
  const jb = await formTurn(ga, "joint letter to the board", {}, async () => ({ goal: "request", audience: "board", ask: "fix the gate" }));
  assert.ok(jb.mailto && /FG-ES/.test(decodeURIComponent(jb.mailto)), "joint letter to the board is watched");
  process.env.FRETGONE_ESCALATION = "1"; process.env.FRETGONE_GROUP_TALLY = "1";
  const inv2 = await formTurn(ga, "invite my neighbors to look into dissolving the hoa", {}, async () => ({ goal: "dissolve", audience: "owners" }));
  assert.ok(inv2.mailto && /FG-GA-/.test(decodeURIComponent(inv2.mailto)) && /Reply all/.test(inv2.text), "neighbors invitation is counted when the tally is on");
  delete process.env.FRETGONE_GROUP_TALLY;
  if (prevEs === undefined) delete process.env.FRETGONE_ESCALATION; else process.env.FRETGONE_ESCALATION = prevEs;
  console.log("form chat ok");
}
main().catch((e) => { console.error(e); process.exit(1); });
