// 出没出事：词只是筛子，问过判断模型才算；只看最新一句；过去了就完。判断模型是假的。
import assert from "node:assert/strict";
import { test } from "node:test";
import { isEmergency, isHappening } from "@/workers/gmail/emergency-intake.mjs";
import { activeNow, happeningNow, mayBeUrgent, NOW_Q, OVER_Q, urgentHandoff } from "./urgent";

const REAL = [
  "Water is coming through my bedroom ceiling right now, third time this month.",
  "The office is closed and the emergency number goes to voicemail. It's still dripping.",
  "We have no heat since Monday and it is freezing.",
  "There is no heat and we have a baby.",
  "The heat is out and we have a newborn.",
  "A pipe just burst in the garage.",
  "I smell gas in the hallway.",
  "My mother is locked in the lift and nobody answers.",
  "A man is stuck in the elevator.",
  "屋顶现在还在漏水，物业没人接电话。",
  "楼道里有煤气味。",
  "家里没暖气，孩子才三个月。",
  "我妈妈被困在电梯里了。",
];
const said = (p: number | null) => { const asked: string[][] = []; return { asked, ask: (async (_: string, q: string[]) => { asked.push(q); return { p: p === null ? null : [p], usd: 0.001 }; }) as never }; };

test("真出事的都过得了筛子，判断模型说是就算", async () => {
  for (const t of REAL) {
    assert.ok(mayBeUrgent(t), t);
    const j = said(0.95);
    assert.deepEqual(await happeningNow(t, false, j.ask), { on: true, hotline: true, usd: 0.001 });
    assert.deepEqual(j.asked, [[NOW_Q]]);
  }
});

test("词碰巧对上的、已经修好的，由判断模型拦下；不沾边的不问", async () => {
  for (const t of ["We have no power over the board. They do whatever they like with our dues in Florida.", "The leak was fixed in May.", "They are still leaking money from reserves.", "漏水五月份已经修好了。"]) {
    const j = said(0.03);
    assert.deepEqual(await happeningNow(t, false, j.ask), { on: false, hotline: false, usd: 0.001 }, t);
    assert.equal(j.asked.length, 1, t);
  }
  const quiet = said(0.9);
  assert.equal((await happeningNow("Dues went up again.", false, quiet.ask)).on, false);
  assert.equal(quiet.asked.length, 0);
});

test("没问成：给热线，不当成出事", async () => assert.deepEqual(await happeningNow("I smell gas in the hallway.", false, said(null).ask), { on: false, hotline: true, usd: 0.001 }));

test("出着事：只问过去了没有；没说过去就还算", async () => {
  const over = said(0.9);
  assert.deepEqual(await happeningNow("It was fixed in May.", true, over.ask), { on: false, hotline: false, usd: 0.001 });
  assert.deepEqual(over.asked, [[OVER_Q]]);
  assert.equal((await happeningNow("Who pays for this?", true, said(0.02).ask)).on, true);
  assert.equal((await happeningNow("Who pays for this?", true, said(null).ask)).on, true);
});

test("车", () => {
  const turn = (): Parameters<typeof urgentHandoff>[0] => ({ drafts: [], steps: [], state: { messages: [], drafts: [], shown: ["records", "repair"] } });
  const got = urgentHandoff(turn(), true);
  assert.deepEqual([got.offers?.map((o) => o.id), got.state.shown, got.state.urgent], [["repair", "emergency", "records"], ["repair", "emergency", "records"], true]);
  const none = urgentHandoff({ ...turn(), state: { ...turn().state, urgent: true } }, false);
  assert.deepEqual([none.offers, none.state.urgent], [undefined, undefined]);
});

test("短信、邮件报修只按词认：真的一样不少，只有“管不了董事会”不算停电", () => {
  for (const t of ["We have no power.", "no power over the weekend", "We've had no power over here since noon", "no heat", "pipe burst", "smell gas"]) assert.ok(isHappening(t) && isEmergency(t), t);
  for (const t of ["We have no power over the board.", "owners have no power over them"]) assert.ok(!isHappening(t), t);
  assert.ok(activeNow(["We have no power"]));
});
