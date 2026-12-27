import assert from "node:assert/strict";
import { hands } from "./connect";
import { phoneLine, run, type Call, type Deps } from "./phone-call";

const saved: Call[] = [], mails: { to: string; subject: string; body: string }[] = [];
let office = true;
const deps: Deps = {
  check: async () => office,
  save: async (c) => { saved.push(c); return true; },
  drop: async () => {},
  mail: async (to, m) => { mails.push({ to, ...m }); return true; },
};
const ctx = { key: "web:v1", said: "The manager is Oak Management, (401) 555-0100. I am Ana, ana@example.com, unit 4.", ip: "1", team: false };
const ask = { who: "Oak Management", number: "401-555-0100", kind: "ask", message: "When will the budget be sent?", their_name: "Ana", their_email: "ana@example.com", state: "rhode island" };

async function main() {
  process.env.FRETGONE_AI_CALLS = "1";
  delete process.env.FRETGONE_PHONE_HAND;
  assert.equal(hands({ key: "web:v1", ip: "1", team: false }).phone_call, undefined, "关着时 AI 手里没有这只手");
  assert.match(String((await run(ask, ctx, deps)).error), /cannot place phone calls/);
  process.env.FRETGONE_PHONE_HAND = "1";
  assert.ok(hands({ key: "web:v1", ip: "1", team: false }).phone_call);
  assert.deepEqual((await run({}, ctx, deps)).missing, ["who", "number", "message", "their_name", "their_email", "state"]);
  assert.match(String((await run({ ...ask, number: "401 555 0199" }, ctx, deps)).error), /never gave this number/);
  assert.match(String((await run({ ...ask, their_email: "boss@example.com" }, ctx, deps)).error), /never gave this address/);
  assert.match(String((await run({ ...ask, state: "Guam" }, ctx, deps)).error), /cannot call Guam/);
  office = false;
  assert.match(String((await run(ask, ctx, deps)).error), /business landlines/);
  assert.equal(saved.length + mails.length, 0);
  office = true;
  const got = await run(ask, ctx, deps);
  assert.equal(got.called, false);
  assert.equal(saved[0].phone, "+14015550100");
  assert.equal(saved[0].state, "Rhode Island");
  assert.equal(mails[0].to, "ana@example.com");
  assert.ok(mails[0].subject.includes(`[FG-PC-${saved[0].confirm}]`));
  assert.match(mails[0].body, /this is an automated assistant calling for Ana\. When will the budget be sent\?/);
  assert.doesNotMatch(mails[0].body, /FretGone/i);
  assert.match(phoneLine([got], false), /single word YES/);
  assert.equal(phoneLine([{ called: false }], false), "");
  console.log("phone hand tests passed");
}
main();
