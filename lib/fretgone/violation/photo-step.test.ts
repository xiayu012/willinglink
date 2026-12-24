import assert from "node:assert/strict";
import Module from "node:module";

const load = (Module as unknown as { _load: (...a: unknown[]) => unknown })._load;
(Module as unknown as { _load: unknown })._load = function (name: string, ...rest: unknown[]) { return name === "server-only" ? {} : load.call(this, name, ...rest); };

async function main() {
  const { firstOfRun, letterIn, recordLines } = await import("./photo-step");
  const { isNotice } = await import("../brain/own-words");
  const { photoWords } = await import("../brain/due-step");
  const letter = "Dear Board,\n\nPlease stop the parking.\n\nSincerely,\nAna";
  assert.equal(letterIn({ messages: [{ role: "user", content: "hi" }, { role: "assistant", content: [{ type: "text", text: letter }] }] }), letter);
  assert.equal(letterIn({ messages: [{ role: "assistant", content: "No letter here." }] }), "");
  assert.equal(recordLines([{ at: "2026-12-24T20:00:00Z", note: "by the gate" }]), "1. Dec 24, 2026, 12:00 PM — by the gate");
  // 通知不算他本人说的话。
  assert.ok(isNotice(photoWords(letter, "1. x")));
  const now = Date.parse("2026-12-24T20:00:00Z");
  const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000);
  assert.ok(firstOfRun([{ id: "a", at: at(0) }], "a", now));
  assert.ok(firstOfRun([{ id: "a", at: at(31) }, { id: "b", at: at(0) }], "b", now));
  assert.ok(!firstOfRun([{ id: "a", at: at(5) }, { id: "b", at: at(0) }], "b", now));
  console.log("photo-step ok");
}
main();
