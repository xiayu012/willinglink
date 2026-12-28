import assert from "node:assert/strict";
import { claimLine, type Deps, openClaim } from "./open-claim";

(async () => {
  const made: unknown[] = [], mails: { to: string; body: string }[] = [], dropped: string[] = [];
  let open = false, room = true, delivers = true;
  const deps: Deps = {
    isOpen: async () => open,
    create: async (input, ip) => { made.push({ input, ip }); return room ? { caseId: "c1", accessToken: "secret-key" } : null; },
    drop: async (id) => { dropped.push(id); },
    mail: async (to, m) => { mails.push({ to, body: m.body }); return delivers; },
  };
  const said = "A limb from the common oak crushed my garage roof in Naperville, Illinois. The quote is $6,200. I am ana@example.com and the board is board@example.org.";
  const ctx = { key: "web:v1", said, ip: "1", team: false };
  const go = (more: Record<string, unknown> = {}) => openClaim({ their_email: "Ana@example.com", state: "il", ...more }, ctx, deps);
  assert.deepEqual((await openClaim({}, ctx, deps)).missing, ["their_email", "state"]);
  assert.equal((await openClaim({ their_email: "ana@example.com", state: "Florida" }, ctx, { ...deps, isOpen: async () => true })).already_open, true);
  assert.match(String((await go({ their_email: "me@example.com" })).error), /never gave/);
  assert.match(String((await go({ hoa_email: "made-up@example.org" })).error), /made-up/);
  assert.equal(made.length, 0);
  const got = await go({ hoa_email: "board@example.org" });
  // 他说过的原样带过去；链接只在发给他本人的邮件里，不回给模型。
  assert.deepEqual(made[0], { input: { email: "ana@example.com", hoaEmail: "board@example.org", state: "IL", summary: said }, ip: "1" });
  assert.deepEqual(mails.map((m) => m.to), ["ana@example.com"]);
  assert.match(mails[0].body, /\/settlement\/c1#key=secret-key/);
  assert.match(mails[0].body, /Reply yes to this email/);
  assert.ok(!JSON.stringify(got).includes("secret-key"));
  assert.match(claimLine([got], false), /link to ana@example\.com; reply yes/);
  open = true;
  assert.equal((await go()).already_open, true);
  assert.equal(made.length, 1);
  open = false, room = false;
  assert.match(String((await go()).error), /too many/);
  room = true, delivers = false;
  assert.match(String((await go()).error), /could not send/);
  assert.deepEqual(dropped, ["c1"]);
  // 邮件渠道：寄件地址已经核验过。
  delivers = true;
  assert.equal((await openClaim({ state: "IL" }, { ...ctx, key: "email:bo@example.com" }, deps)).sent_to, "bo@example.com");
  assert.equal(claimLine([{ sent: false }], false), "");
  console.log("ok: open-claim");
})();
