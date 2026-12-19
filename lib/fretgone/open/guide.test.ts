import assert from "node:assert/strict";
import { cleanState, guideTurn, sane, type GuideDeps } from "./guide";
import { formById } from "./form-chat";
import type { Suggestion } from "./suggest";

// 导购的流程由代码定，这里不调模型：挑功能、抽字段、补问都用假的。
const tool = (id: string, title: string): Suggestion => ({ id, title, what: `${title}.`, href: `/#${id}-preview` });
const deps = (over: Partial<GuideDeps> = {}): GuideDeps => ({
  suggest: async () => [tool("tow-notice", "The HOA towed your car"), tool("management-company", "Your management company is not doing its job")],
  extract: async () => ({}),
  detail: async () => null,
  ...over,
});

async function main() {
  // 第一句：两个功能进车；两个都要州，只问一次
  const a = await guideTurn({ text: "The HOA towed my car from the street in front of my house" }, deps());
  assert.deepEqual(a.items.map((i) => i.id), ["tow-notice", "management-company"]);
  assert.match(a.say, /^I put 2 tools in your cart/);
  assert.equal(a.ask, "Which state is the home in?");
  assert.equal(a.items.every((i) => !i.ready), true);

  // 回答“Texas”：模型没接住，代码按选项名接；一次回答填进两个功能，都装好
  const b = await guideTurn({ text: "Texas", state: a.state }, deps());
  assert.deepEqual(b.items.map((i) => [i.values.state, i.ready]), [["Texas", true], ["Texas", true]]);
  assert.notEqual(b.ask, "Which state is the home in?");
  // 之后是每个功能一次补充细节（模型不在时用字段说明拼一句），答案由抽取填进去
  assert.match(b.ask ?? "", /\?$/);
  const c = await guideTurn({ text: "last week, they charged me $480", state: b.state }, deps({ extract: async (form) => (form.id === "tow-notice" ? { amount: "$480", when: "last week" } : null) }));
  assert.equal(c.items[0].values.amount, "$480");
  assert.ok(c.items[0].facts.includes("$480"));

  // 一路跳过：每个功能的补充细节只问一次，署名只问一次，然后结束
  let s = c;
  const seen = new Set<string>();
  for (let i = 0; i < 6 && !s.done; i++) {
    assert.ok(s.ask && !seen.has(s.ask), `repeated question: ${s.ask}`);
    seen.add(s.ask);
    s = await guideTurn({ skip: true, state: s.state }, deps());
  }
  assert.equal(s.done, true);
  assert.match(s.say, /Everything is packed/);
  assert.equal(s.ask, undefined);

  // 署名：“名字, 地址”直接接住，并铺到每个功能
  const signQ = await guideTurn({ text: "The HOA towed my car", state: undefined }, deps({ suggest: async () => [tool("tow-notice", "The HOA towed your car")] }));
  let t = await guideTurn({ text: "Texas", state: signQ.state }, deps());
  while (t.ask && !/signed with/.test(t.ask)) t = await guideTurn({ skip: true, state: t.state }, deps());
  const signed = await guideTurn({ text: "Ana Lopez, 12 Oak Lane", state: t.state }, deps());
  assert.deepEqual([signed.items[0].values.name, signed.items[0].values.home, signed.done], ["Ana Lopez", "12 Oak Lane", true]);

  // 用户拿掉的功能不再被问；必填被跳过后不再追问
  const off = cleanState({ ...a.state, items: a.state.items.map((i, n) => ({ ...i, off: n === 0 })) });
  const d = await guideTurn({ skip: true, state: off }, deps());
  assert.notEqual(d.ask, "Which state is the home in?");
  assert.equal(d.items[0].off, true);

  // 浏览器带上来的状态不可信：不认识的功能、乱填的字段被清掉
  const dirty = cleanState({ said: ["x"], items: [{ id: "nope", values: {} }, { id: "tow-notice", values: { state: "Narnia", amount: 5, evil: "x" } }], asked: { key: 1 } });
  assert.deepEqual(dirty.items, [{ id: "tow-notice", values: {}, off: false, detailAsked: false }]);
  assert.equal(dirty.asked, undefined);
  // 乱填的值挡掉：地址没有门牌号、协会名只是“HOA”、名字是代词、整段故事塞进一个栏位
  const tow = formById("tow-notice")!;
  const long = "The car was parked in the visitor lot overnight. ".repeat(12);
  const cleaned = sane(tow, { home: "Florida", hoaName: "HOA", name: "my neighbor", where: long, amount: "$480" });
  assert.deepEqual([cleaned.home, cleaned.hoaName, cleaned.name, cleaned.amount], [undefined, undefined, undefined, "$480"]);
  assert.ok(String(cleaned.where).length <= 240 && /\.$/.test(String(cleaned.where)));
  assert.deepEqual(sane(tow, { home: "12 Oak Lane", hoaName: "Maple Court HOA", name: "Ana Lopez" }), { home: "12 Oak Lane", hoaName: "Maple Court HOA", name: "Ana Lopez" });
  console.log("guide ok");
}
main();

// 三个老功能（罚款、账单、催物业）也问得到点上：各自的必填先问，州共用。
(async () => {
  const pick = (ids: string[]): GuideDeps => ({ suggest: async () => ids.map((id) => ({ id, title: id, what: "x.", href: `/#${id}-preview` })), extract: async () => ({}), detail: async () => null });
  const a = await guideTurn({ text: "I got a fine and my account also shows a late fee I do not owe" }, pick(["fine-dispute", "account-dispute", "owner-request"]));
  assert.equal(a.ask, "Which state is the home in?");
  const b = await guideTurn({ text: "Florida", state: a.state }, pick([]));
  assert.deepEqual(b.items.map((i) => i.values.state), ["Florida", "Florida", "Florida"]);
  assert.equal(b.ask, "What is the fine or notice for, how much is it, and what date is on it?");
  const c = await guideTurn({ text: "$100 for trash cans left out, dated March 3", state: b.state }, pick([]));
  assert.equal(c.items[0].values.fines, "$100 for trash cans left out, dated March 3");
  assert.equal(c.items[0].ready, true);
  assert.equal(c.ask, "Which charge is wrong, how much is it, and when did it show up?");
  // 回答 A 功能的问题时，B 功能已经装好的栏位不被改写，模型也看不到问题原文
  const seenBy: Record<string, string> = {};
  const two = pick(["tow-notice", "owner-request"]);
  const t1 = await guideTurn({ text: "The HOA towed my car and the manager ignores my emails asking for the tow record" }, { ...two, extract: async (form) => (form.id === "owner-request" ? { request: "send me the tow record" } : null) });
  const t2 = await guideTurn({ text: "Texas", state: t1.state }, { ...two, suggest: async () => [], detail: async () => "What date was the car towed?" });
  assert.equal(t2.ask, "What date was the car towed?");
  const t3 = await guideTurn({ text: "June 3", state: t2.state }, { suggest: async () => [], detail: async () => null, extract: async (form, message) => { seenBy[form.id] = message; return (form.id === "owner-request" ? { request: "What date was the car towed" } : { when: "June 3" }) as Record<string, string>; } });
  assert.equal(t3.items.find((i) => i.id === "owner-request")?.values.request, "send me the tow record");
  assert.equal(t3.items.find((i) => i.id === "tow-notice")?.values.when, "June 3");
  assert.equal(seenBy["owner-request"], "June 3");
  assert.match(seenBy["tow-notice"], /^Question: What date/);
  // 中文说话就用中文问；state 里留的是英文原句；翻译失败退回英文；英文用户不调翻译
  let calls = 0;
  const zhFail = await guideTurn({ text: "物业把我的车拖走了，还收了我480美元" }, { ...pick(["tow-notice"]), translate: async () => null });
  assert.equal(zhFail.ask, "Which state is the home in?");
  const zh = await guideTurn({ text: "物业把我的车拖走了，还收了我480美元" }, { ...pick(["tow-notice"]), translate: async (t, lang) => { calls++; return `[${lang}] ${t}`; } });
  assert.equal(zh.ask, "[Simplified Chinese] Which state is the home in?");
  assert.equal(zh.state.asked?.q, "Which state is the home in?");
  const before = calls;
  await guideTurn({ text: "The HOA towed my car and charged me" }, { ...pick(["tow-notice"]), translate: async (t) => { calls++; return t; } });
  assert.equal(calls, before);
  // 第二批老功能：必填问得到
  const ev = await guideTurn({ text: "I want to install an EV charger at my condo in Texas" }, { ...pick(["ev-charger"]), extract: async () => ({ state: "Texas" }) });
  assert.match(ev.ask ?? "", /Where would the charger go/);
  const ev2 = await guideTurn({ text: "my assigned parking space", state: ev.state }, pick([]));
  assert.deepEqual([ev2.items[0].values.where, ev2.items[0].ready], ["assigned", true]);
  // 第一轮没有必填要问时：先交购物车（more），下一次不带话的请求才给补充细节那一句
  const fast = await guideTurn({ text: "My neighbor two doors down keeps parking a boat on the street in front of my house in Texas" }, { ...pick(["street-parking"]), detail: async () => "What is the street called?" });
  assert.deepEqual([fast.ask, fast.more, fast.done], [undefined, true, false]);
  const then = await guideTurn({ state: fast.state }, { ...pick([]), detail: async () => "What is the street called?" });
  assert.deepEqual([then.ask, then.more], ["What is the street called?", undefined]);
  // 中文短句也算一段话：直接挑、直接装
  const zhFree = await guideTurn({ text: "物业把我的车拖走了，还收了我四百八十美元，没有任何标牌" }, { extract: async () => ({}), detail: async () => null, translate: async (t) => t, suggest: async () => [{ id: "tow-notice", title: "The HOA towed your car", what: "x.", href: "/#tow-notice-preview" }] });
  assert.deepEqual(zhFree.items.map((i) => i.id), ["tow-notice"]);
  console.log("guide old flows ok");
})();

// 第三批：修改章程在单独的页面，必填一项项问；IDR 只问州
(async () => {
  const pick = (ids: string[]): GuideDeps => ({ suggest: async () => ids.map((id) => ({ id, title: id, what: "x.", href: id === "amendment" ? "/amendment" : `/#${id}-preview` })), extract: async () => ({}), detail: async () => null });
  const a = await guideTurn({ text: "Our rules ban mini-split air conditioners and most of us want that changed" }, pick(["amendment", "idr"]));
  assert.equal(a.ask, "Which rule do you want changed? A few words are enough.");
  const b = await guideTurn({ text: "Allow ductless mini-split systems", state: a.state }, pick([]));
  assert.equal(b.items[0].values.title, "Allow ductless mini-split systems");
  assert.equal(b.ask, "What should the rule say instead?");
  const c = await guideTurn({ text: "Owners may install a mini-split with the outdoor unit behind the house", state: b.state }, pick([]));
  const d = await guideTurn({ text: "Texas", state: c.state }, pick([]));
  assert.deepEqual(d.items.map((i) => [i.values.state, i.ready]), [["Texas", true], ["Texas", true]]);
  console.log("guide third batch ok");
})();

// 有疑虑才问：聪明模型说有一处没听明白，就先问这一处；答完带着答案重挑，购物车以新挑的为准；最多问两次；没疑虑就不问
(async () => {
  const t = (id: string) => ({ id, title: id, what: "x.", href: `/#${id}-preview` });
  let n = 0;
  const pick = async () => { n++; return n === 1 ? { items: [t("repair"), t("neighbor-leak")], unclear: "Is the water coming from the unit above you, or from the roof?" } : { items: [t("neighbor-leak")] }; };
  const base = { extract: async () => ({}), detail: async () => null, translate: async (x: string) => x };
  const a = await guideTurn({ text: "Water keeps coming through my bedroom ceiling and nobody will fix it" }, { ...base, pick });
  assert.equal(a.ask, "Is the water coming from the unit above you, or from the roof?");
  assert.deepEqual([a.state.asked?.key, a.state.doubts, a.items.map((i) => i.id)], ["?", 1, ["repair", "neighbor-leak"]]);
  const b = await guideTurn({ text: "From the unit above, their washing machine", state: a.state }, { ...base, pick });
  assert.deepEqual(b.items.map((i) => i.id), ["neighbor-leak"]);
  assert.notEqual(b.state.asked?.key, "?");
  const clear = await guideTurn({ text: "The HOA towed my car from the visitor lot last week and charged me $480" }, { ...base, pick: async () => ({ items: [t("tow-notice")] }) });
  assert.equal(clear.ask, "Which state is the home in?");
  let asked = 0;
  let s = await guideTurn({ text: "Something is wrong with my account and the board is ignoring the whole thing" }, { ...base, pick: async () => ({ items: [t("records")], unclear: `What exactly is wrong, number ${++asked}?` }) });
  for (let i = 0; i < 4 && s.state.asked?.key === "?"; i++) s = await guideTurn({ text: "It is about a late fee they added last month that I do not owe", state: s.state }, { ...base, pick: async () => ({ items: [t("account-dispute")], unclear: `And what else, number ${++asked}?` }) });
  assert.equal(s.state.doubts, 2);
  console.log("guide doubt ok");
})();

// 补充细节那一句：模型判断“没有该问用户的”（回空）时，这个功能不补问，直接往下走到落款
(async () => {
  const t = (id: string) => ({ id, title: id, what: "x.", href: `/#${id}-preview` });
  const r = await guideTurn({ text: "The HOA fined me for parking on Maple Lane, a public street, the notice came December 1, I live in Texas", state: undefined }, { pick: async () => ({ items: [t("street-parking")] }), extract: async () => ({ street: "Maple Lane", state: "Texas" }), detail: async () => "", translate: async (x: string) => x });
  const s = r.more ? await guideTurn({ text: "", state: r.state }, { pick: async () => ({ items: [] }), extract: async () => ({}), detail: async () => "", translate: async (x: string) => x }) : r;
  assert.equal(s.state.asked?.key, "sign");
  assert.equal(s.state.asks ?? 0, 0);
  console.log("guide no-detail ok");
})();

// 八个只需要州的功能：导购问州，答完就装好，州交给页面
(async () => {
  const t = (id: string) => ({ id, title: id, what: "x.", href: `/#${id}-preview` });
  const deps = { pick: async () => ({ items: [t("reject-budget")] }), extract: async (_f: unknown, m: string) => (/colorado/i.test(m) ? { state: "Colorado" } : {}), detail: async () => "", translate: async (x: string) => x };
  const a = await guideTurn({ text: "The board adopted a budget that raises dues 40 percent and we owners want to vote it down" }, deps as never);
  assert.equal(a.ask, "Which state is the home in?");
  const b = await guideTurn({ text: "Colorado", state: a.state }, deps as never);
  assert.deepEqual([b.items[0].id, b.items[0].values.state, b.items[0].ready], ["reject-budget", "Colorado", true]);
  console.log("guide state-only ok");
})();

// 没有合适的功能：老实说没有，并问他想要什么结果；购物车是空的，不塞自由写信
(async () => {
  const base = { extract: async () => ({}), detail: async () => null, translate: async (x: string) => x };
  const none = await guideTurn({ text: "My neighbor's tree drops leaves in my pool and I would like some advice about it" }, { ...base, pick: async () => ({ items: [], unclear: "We do not have a tool for this yet. What would you want to happen with the tree?" }) });
  assert.deepEqual([none.items.length, none.done, none.state.asked?.key], [0, false, "?"]);
  assert.equal(none.say, ""); // 模型的问句已经说明了没有这个功能
  assert.equal((await guideTurn({ text: "something odd is going on with my HOA and I do not know what to do" }, { ...base, pick: async () => ({ items: [] }) })).say, "I do not have a tool for this one yet.");
  assert.equal(none.ask, "We do not have a tool for this yet. What would you want to happen with the tree?");
  const plain = await guideTurn({ text: "something odd is going on with my HOA and I do not know what to do" }, { ...base, pick: async () => ({ items: [] }) });
  assert.match(plain.ask ?? "", /tell me what happened and what you want to happen/);
  // 像服务员推菜：看出问题就推一个功能问要不要；“要”进购物车、“不要”丢掉，都不叫模型
  const talking = deps({ talk: async (): Promise<{ say: string; offers: { id: string; pitch: string }[] }> => ({ say: "You were towed.\n1. The reason matters.", offers: [{ id: "tow-notice", pitch: "No reason given: want us to ask for it?" }, { id: "management-company", pitch: "Want the board to take up the company?" }] }) });
  const k = await guideTurn({ text: "The HOA towed my car from the street in front of my house" }, talking);
  assert.equal(k.offer, true);
  assert.equal(k.ask, "No reason given: want us to ask for it?");
  assert.deepEqual(k.items.map((i) => i.pending), [true, true]);
  const m = await guideTurn({ text: "Add it", state: k.state }, talking);
  assert.equal(m.ask, "Want the board to take up the company?");
  assert.deepEqual(m.items.map((i) => i.pending), [false, true]);
  const n = await guideTurn({ skip: true, state: m.state }, talking);
  assert.equal(n.offer, undefined);
  assert.deepEqual(n.items.map((i) => i.id), ["tow-notice"]);
  assert.equal(n.ask, "Which state is the home in?");
  // 插话提问：回答他，原来的推荐问题还在，购物车不动
  const asking = deps({ talk: async (): Promise<{ say: string; offers: { id: string; pitch: string }[] }> => ({ say: "You were towed.\n1. The reason matters.", offers: [{ id: "tow-notice", pitch: "Want us to ask for the reason?" }] }), answer: async () => "That depends on the signs." });
  const q1 = await guideTurn({ text: "The HOA towed my car from the street in front of my house" }, asking);
  const q2 = await guideTurn({ text: "Is that legal?", state: q1.state }, asking);
  assert.equal(q2.say, "That depends on the signs.");
  assert.equal(q2.ask, "Want us to ask for the reason?");
  assert.equal(q2.offer, true);
  assert.deepEqual(q2.items.map((x) => x.pending), [true]);
  assert.equal(q2.state.said.length, 1);
  console.log("guide no-tool ok");
})();
