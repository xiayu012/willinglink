import assert from "node:assert/strict";
import { type Deps, type Draft, run, TOOL } from "./send-letter";

(async () => {
  const saved: Draft[] = [], mails: { to: string; subject: string; body: string }[] = [], dropped: string[] = [];
  let room = true, delivers = true;
  const deps: Deps = {
    save: async (_ref, d) => { if (room) saved.push(d); return room; },
    drop: async (ref) => { dropped.push(ref); },
    mail: async (to, m) => { mails.push({ to, ...m }); return delivers; },
  };
  const ctx = { key: "web:v1", said: "I am Ana Li, ana@example.com. The board is board@example.org.", ip: "1", team: false };
  const args = { to: ["Board@example.org"], subject: "The broken gate [FG-ES-zzzzzz]", letter: "Dear Board,\n\nThe gate has been broken since March. Please tell me in writing when it will be fixed.", their_name: "Ana Li", their_email: "ana@example.com" };
  const go = (more: Record<string, unknown> = {}, c = ctx) => run({ ...args, ...more }, c, deps);
  assert.deepEqual((await run({ subject: "x" }, ctx, deps)).missing, ["to", "letter", "their_name", "their_email"]);
  assert.match(String((await go({ to: ["made-up@example.org"] })).error), /never gave this address: made-up@example.org/);
  assert.match(String((await go({ their_email: "me@example.com" })).error), /me@example.com/);
  assert.match(String((await go({ letter: `${args.letter} [date]` })).error), /blank: \[date\]/);
  assert.match(String((await go({ to: ["ana@example.com"] })).error), /their own address/);
  assert.match(String((await go({ to: ["contact@fretgone.com"] }, { ...ctx, said: `${ctx.said} contact@fretgone.com` })).error), /our own address/);
  assert.equal(mails.length, 0);
  assert.deepEqual(await go(), { sent: false, waiting_for: "Ana Li's yes; the email we just sent to ana@example.com says how to give it", sent_to: "ana@example.com", to: ["board@example.org"] });
  assert.equal(mails[0].to, "ana@example.com");
  assert.match(mails[0].subject, /\[FG-SL-[a-z0-9]{10}\]$/);
  assert.equal(saved[0].subject, "The broken gate");
  assert.ok(saved[0].letter.endsWith("\n\nAna Li"));
  assert.equal(saved[0].outside, false);
  assert.equal((await go({ letter: `Dear Neighbor,\n\n${args.letter.slice(12)}` }), saved[1].outside), true);
  // 邮件渠道：寄件地址已经核验过，不用他在话里再打一遍。
  assert.equal((await go({}, { ...ctx, key: "email:ana@example.com", said: "Please write board@example.org" })).sent_to, "ana@example.com");
  room = false;
  assert.match(String((await go()).error), /too many/);
  room = true, delivers = false;
  assert.match(String((await go()).error), /could not send/);
  assert.equal(dropped.length, 1);
  assert.deepEqual(TOOL.parameters.required, ["to", "subject", "letter", "their_name", "their_email"]);
  console.log("send-letter ok");
})();
