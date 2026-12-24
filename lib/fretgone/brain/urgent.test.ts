import assert from "node:assert/strict";
import { activeNow, urgentHandoff } from "./urgent";

for (const t of [
  "Water is coming through my bedroom ceiling right now, third time this month.",
  "The office is closed and the emergency number goes to voicemail. It's still dripping.",
  "We have no heat since Monday and it is freezing.",
  "A pipe just burst in the garage.",
  "屋顶现在还在漏水，物业没人接电话。",
]) assert.ok(activeNow([t]), t);
for (const t of [
  "Because we had a past claim where an upper unit leaked into lower units, we are high risk.",
  "The roof leaked last spring and they never paid me back.",
  "How do emergency repairs work without a manager?",
  "I got served with a lawsuit about my fence. What do I do?",
  "上周收到通知要交特别摊派，说是修阳台。",
]) assert.ok(!activeNow([t]), t);

const turn = (): Parameters<typeof urgentHandoff>[0] => ({ drafts: [], steps: [], state: { messages: [], drafts: [], shown: ["records", "repair"] } });
const got = urgentHandoff(turn(), ["It's still dripping."]);
assert.deepEqual([got.urgent, got.reply.offers?.map((o) => o.id), got.reply.state.shown], [true, ["repair", "emergency", "records"], ["repair", "emergency", "records"]]);
const none = urgentHandoff(turn(), ["Dues went up."]);
assert.deepEqual([none.urgent, none.reply.offers], [false, undefined]);
console.log("ok: urgent");
process.exit(0);
