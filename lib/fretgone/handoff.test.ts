import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanHanded, cleanStored, isToken, newToken, read } from "./handoff";

test("转手：没有信不收；经过和法条里的链接拿掉", () => {
  assert.equal(cleanHanded({ letter: { body: "short" } }), undefined);
  const got = cleanHanded({ from: "Ann\nLee", matter: "see https://bad.example/x now", letter: { subject: "Hi", body: "x".repeat(50) } })!;
  assert.equal(got.from, "Ann Lee");
  assert.equal(got.matter, "see  now");
  assert.ok(isToken(newToken()));
});

test("转手：认领前能收回，认领后收不回；寄出看得到", () => {
  const row = (step: string, vid: string) => ({ step, vid, detail: null });
  assert.equal(read([row("made", "a")]).status, "open");
  assert.equal(read([row("made", "a"), row("revoked", "a")]).status, "revoked");
  assert.equal(read([row("made", "a"), row("claimed", "b"), row("revoked", "a")]).status, "claimed");
  assert.equal(read([row("made", "a"), row("claimed", "b"), row("sent", "b")]).status, "sent");
  assert.equal(read([row("made", "a"), row("claimed", "b")]).taker, "b");
});

test("转手：法条原文不收也不给，旧链接里存着的也拿掉", () => {
  const raw = { law: "Fla. Stat. 720.3075 flags...", letter: { body: "x".repeat(50) } };
  assert.ok(!("law" in cleanHanded(raw)!));
  assert.ok(!("law" in cleanStored(JSON.stringify(raw))));
});
