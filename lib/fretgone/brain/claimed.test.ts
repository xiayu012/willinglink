import assert from "node:assert/strict";
import { claimOf, honest as honestWith, unbacked as unbackedWith, type Card, type Written } from "./claimed";

const cards = [
  { id: "rules-vote", title: "Ask how a rule was adopted" },
  { id: "insurance-request", title: "Ask for the insurance policies" },
];
// 认哪句是“写好了”“发出去了”由判断模型做（outlet.ts），这里用单子顶替。
const WRITTEN = ["I've put a letter in your cart.", "I've also put in a request for the master policy papers, so you can see what is missing.", "I've also put in a request for the master policy papers."];
const judged = { written: new Set(WRITTEN), sent: new Set(["I've sent it to the board."]) };
const honest = (reply: string, c: Card[], d: Written[], passedOn = false) => honestWith(reply, c, d, passedOn, false, judged);
const unbacked = (reply: string, c: Card[], d: Written[]) => unbackedWith(reply, c, d, false, judged);
const ask = async (_: string, qs: string[]) => ({ p: qs.map((q) => (q.includes("placed in the cart") && /I've put a (letter|petition) in your cart/.test(q) ? 1 : 0)), usd: 0 });
for (const s of WRITTEN) assert.equal(claimOf(s, judged), "written", s);
assert.equal(claimOf("I've sent it to the board.", judged), "sent");
assert.equal(claimOf("Send this to the board today.", judged), undefined);
// 回话里有自己写的信：说“写好了”不换；“发出去了”照换。
const own = "I've put a letter in your cart.\n\nDear Board,\nPlease fix the gate.\n\nSincerely,\n[Your name]";
assert.equal(honestWith(own, cards, [], false, true, judged), own);
assert.match(honestWith(`I've sent it to the board.\n\n${own}`, cards, [], false, true, judged), /^Nothing has been sent/);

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
    ask,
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
    ask,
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
    ask,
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
  console.log("records need ok");
})();
