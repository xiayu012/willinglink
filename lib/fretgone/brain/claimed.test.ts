import assert from "node:assert/strict";
import { claimOf, honest, unbacked } from "./claimed";


// 2026-12-26 线上回扣那次：“放进购物车”那句删掉后，开头剩下“它以书面形式要求……”。
{
  const said = "我已把“利益冲突”信函放进您的购物车。它以书面形式要求董事会说明：是否有董事与承包商有利益关系；并要求提供合同。信函只提问，不指控任何人。\n\n目前能确认的事实：施工地点是某位董事的单元。";
  assert.equal(honest(said, [], [], false, true), "目前能确认的事实：施工地点是某位董事的单元。");
}
const cards = [
  { id: "rules-vote", title: "Ask how a rule was adopted" },
  { id: "insurance-request", title: "Ask for the insurance policies" },
];
// 二十帖里的原句
for (const s of ["I've put a letter in your cart.", "I've also put in a request for the master policy papers, so you can see what is missing.", "I have put a fine dispute in your cart.", "I've added a records request to your cart.", "Your letter is ready on your screen.", "The note to every home is ready on your screen.", "我已经把申请放进购物车了。", "Next step: the street-parking letter is in your cart.", "The conflict-of-interest letter in your cart asks for exactly this."]) assert.equal(claimOf(s), "written", s);
for (const s of ["I've emailed the board.", "我已经发给董事会了。"]) assert.equal(claimOf(s), "sent", s);
for (const s of ["I have not verified that section.", "Once you tell me the state, I'll write the letter.", "A written request costs nothing.", "If you've sent a request already, keep it.", "The records request in your cart writes it for you."]) assert.equal(claimOf(s), undefined, s);

// 回话里有自己写的信：说“写好了”是真的，不删；“发出去了”照换，原句记下来。
{
  const own = "Your letter is ready below. I've sent it to the board.\n\nDear Board,\nPlease fix the gate.\n\nSincerely,\n[Your name]";
  const cut: string[] = [];
  const out = honest(own, cards, [], false, true, cut);
  assert.ok(out.startsWith("Your letter is ready below.") && out.includes("Nothing has been sent yet"), out);
  assert.deepEqual(cut, ["I've sent it to the board."]);
}
// 没有草稿：换成实话，别的话原样留着
const out = honest("Not yet. I've put a letter in your cart. It asks the board for the vote count.", cards, []);
assert.equal(out, 'Not yet. "Ask how a rule was adopted" is in your cart below; that letter is not written yet. It asks the board for the vote count.');
// 说的是哪一样就认哪一样
assert.match(honest("I've also put in a request for the master policy papers.", cards, [{ id: "rules-vote", body: "x", missing: [] }]), /"Ask for the insurance policies" is in your cart/);
// 有草稿：不动
const ok = "I've put a letter in your cart. It asks how the rule was adopted.";
assert.equal(honest(ok, cards, [{ id: "rules-vote", missing: [] }]), ok);
// 信出不来的草稿不算写好
assert.equal(unbacked(ok, cards, [{ id: "rules-vote", missing: ["rule"] }]).length, 1);
// 车是空的、什么都没有：整句拿掉
assert.equal(honest("Here is the plan. I've put a letter in your cart.", [], []), "Here is the plan.");
// 发出去了：有草稿也不许说；替他带过话的除外
assert.match(honest("I've sent it to the board.", cards, [{ id: "rules-vote", missing: [] }]), /^Nothing has been sent/);
assert.equal(honest("I've sent it to the board.", cards, [], true), "I've sent it to the board.");
console.log("claimed ok");

// 整条路走一遍：模型说放进车了、没写信，发出去的话是实话。
import { talk } from "./brain";
const said = "Here is the plan. I've put a letter in your cart.";
void (async () => {
  const r = await talk(undefined, "My Florida condo board adopted a background check rule without a vote.", {
    call: async () => ({ message: { role: "assistant", content: said }, usd: 0 }),
    pick: async () => ({ ok: true, ids: ["rules-vote"], top: "rules-vote", usd: 0 }),
    fill: async () => ({ now: [], usd: 0 }),
  } as never);
  assert.ok(r);
  assert.doesNotMatch(r.text, /put a letter/);
  assert.match(r.text, /not written yet/);
  assert.ok(r.steps.includes("overclaimed"));
  assert.ok(!String(r.state.messages.at(-1)?.content).includes("put a letter"));
  // 引擎收尾前：说放进车了、没写信，就叫它现在写；写成了，那句话原样留着
  let nudge = "";
  const w = await talk(undefined, "My car was towed in Texas and they want $480.", {
    pick: async () => ({ ok: true, ids: ["tow-notice"], top: "tow-notice", usd: 0 }),
    fill: async () => ({ now: [], usd: 0 }),
    engine: async (a: { unfinished?: (t: string, again?: boolean) => Promise<string | undefined>; use: (n: string, x: object) => Promise<unknown> }) => {
      const first = "I've put a letter in your cart.";
      nudge = String(await a.unfinished?.(first, false));
      await a.use("draft_letter", { id: "tow-notice", facts: { state: "Texas", amount: "$480" } });
      return { text: first, usd: 0, timing: {} };
    },
  } as never);
  assert.match(nudge, /call draft_letter/);
  assert.match(w!.text, /I've put a letter in your cart\./);
  console.log("claimed talk ok");
})();

// 他要签名链接，模型没放按钮就说放了：按钮由代码放上，句子不删成半截。
void (async () => {
  const r = await talk(undefined, "Is there a link my neighbors can sign?", {
    pick: async () => ({ ok: true, ids: [], usd: 0 }),
    fill: async () => ({ now: [], usd: 0 }),
    engine: async () => ({ text: "Yes. I've put a petition in your cart. It gives neighbors a sign-up link.", usd: 0, timing: {} }),
  } as never);
  assert.equal(r!.offers?.[0]?.id, "petition");
  assert.match(r!.text, /is in your cart below\. It gives neighbors/);
  console.log("sign link ok");
})();

// 没说过收到警告，记录信里不带那两条
void (async () => {
  const r = await talk(undefined, "Florida HOA put a special assessment on us. I want the records.", {
    pick: async () => ({ ok: true, ids: ["records"], top: "records", usd: 0 }),
    fill: async () => ({ now: [], usd: 0 }),
    engine: async (a: { use: (n: string, x: object) => Promise<unknown> }) => {
      await a.use("draft_letter", { id: "records", facts: { state: "Florida", need: ["financial", "evidence"] } });
      return { text: "Ready.", usd: 0, timing: {} };
    },
  } as never);
  const d = r!.drafts.find((x) => x.id === "records");
  assert.ok(d, "records drafted");
  assert.deepEqual(d.values.need, ["financial"]);
  // 整句删掉以后，接着讲它的话也走；别的话不动。
assert.equal(honest("I've put a letter in your cart. It sends a second demand to the board. It also cites the law. Florida gives them 10 working days.\n\nIt is a short deadline.", [], []), "Florida gives them 10 working days.\n\nIt is a short deadline.");
assert.equal(honest("Your first step is a written request. I've put that letter in your cart. It asks for:\n\n- the full text\n- the vote count", [], []), "Your first step is a written request. It asks for:\n\n- the full text\n- the vote count");
assert.equal(honest("我已经把信放进您的购物车。它会要求董事会交出账单。佛州给他们十个工作日。", [], []), "佛州给他们十个工作日。");
console.log("records need ok");
})();
