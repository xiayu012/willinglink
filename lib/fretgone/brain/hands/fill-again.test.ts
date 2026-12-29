// 同一张表填第二回（2026-12-28 受托人案）：把请法院做的那条改短了，不留旧的；读过的法条的条号写在哪一格都留着，没读过的照旧空出来；经过说短了不丢细节。
import assert from "node:assert/strict";
import { test } from "node:test";
import { run, together } from "./fill-form";

const said = "I live in Missouri. The trustees passed new bylaws by themselves. We voted them out twice and they refused to leave.";
const LONG = "Remove the directors for gross abuse of authority (assuming Missouri, § 355.356, which requires 10% of the voting power), or dissolve the corporation for illegal or oppressive control (§ 355.726, which requires 50 members or 5% of the voting power)";
const SHORT = "Remove the directors for gross abuse of authority, or dissolve the corporation for illegal or oppressive control";
const read = "RSMo § 355.356. Removal of directors by judicial proceeding.\n---\nRSMo 355.726. Grounds for judicial dissolution.";

test("要求改短了：只留新的；真是另加的一条：两条都在", () => {
  assert.deepEqual(together({ orders: [LONG] }, { orders: [SHORT] }).orders, [SHORT]);
  const more = "Declare the bylaws the board adopted on its own void";
  assert.deepEqual(together({ orders: [LONG] }, { orders: [more] }).orders, [LONG, more]);
});

test("经过说短了，前面的细节还在", () => {
  const before = "On March 3 he came to my door with an axe and said he would come back for us at night";
  assert.deepEqual(together({ events: [before] }, { events: ["he came to my door with an axe"] }).events, [before, "he came to my door with an axe"]);
});

test("读过的条号留着，没读过的空出来", async () => {
  const doc = async (law: string) => String((await run({ form: "court_claim", facts: { state: "Missouri", events: ["The trustees passed new bylaws by themselves."], orders: [LONG] } }, { key: "", said, read: law }, new Date("2026-12-29T05:00:00Z"))).document);
  assert.match(await doc(read), /§ 355\.356[\s\S]*§ 355\.726/);
  assert.doesNotMatch(await doc(read), /\[number\]/);
  assert.doesNotMatch(await doc("RSMo § 355.35"), /355\.356/);
});
