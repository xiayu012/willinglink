import assert from "node:assert/strict";
import { afterthought, worthSaying } from "./afterthought";
import { talk } from "./brain";
import { record } from "./engine";
import { personSaid, SELF_LINE, THOUGHT_LINE } from "./own-words";

(async () => {
  // jimmy 2026-12-26 点赞批准的原句，一个字不改。
  assert.equal(THOUGHT_LINE, "Is there anything important you have not told me yet? If not, reply with nothing.");
  // 代码替他说的，不算他说过的话。
  assert.equal(personSaid([{ role: "user", content: "They towed my car." }, { role: "user", content: THOUGHT_LINE }]), "They towed my car.");

  const first = "Call the police first.\n\nAsk the board which rule he relies on.";
  for (const quiet of ["", "Nothing.", "nothing", "没有了。", "(Nothing)"]) assert.equal(worthSaying(quiet, first), "", quiet);
  assert.equal(worthSaying("Nothing in the bylaws lets one director do this.", first), "Nothing in the bylaws lets one director do this.");
  assert.equal(worthSaying("Call the police first. The common area belongs to every owner.", first), "The common area belongs to every owner.");
  assert.equal(worthSaying("Call the police first.", first), "", "只重复说过的，等于没话说");

  // 想的时候要看得见自己刚说的整段，不是开头 200 字；更早的照旧只留开头。
  const long = `${"A long earlier answer. ".repeat(30)}END`;
  const history = [{ role: "user", content: "old" }, { role: "assistant", content: long }, { role: "user", content: "new" }, { role: "assistant", content: long }, { role: "user", content: SELF_LINE }, { role: "assistant", content: "Dear Board," }] as never;
  assert.equal(record(history).split("END").length, 1);
  assert.equal(record(history, true).split("END").length, 2);

  // 引擎交白卷：不出声，不去叫别的模型重答。
  const never = (async () => { throw new Error("must not run"); }) as never;
  const silent = (async () => ({ text: "", usd: 0.001, timing: { tools: [] } })) as never;
  const state = { messages: [{ role: "user", content: "They towed my car." }, { role: "assistant", content: first }], drafts: [] } as never;
  const quiet = await talk(state, THOUGHT_LINE, { channel: "web", bare: true, engine: silent, call: never, pick: never, fill: never, routes: async () => [], nearTools: async () => [], silent: true });
  assert.equal(quiet?.text, "");

  const got = await afterthought({ text: first, state, steps: [], drafts: [], usd: 0 } as never, async (s, line) => { assert.equal(line, THOUGHT_LINE); s.messages.push({ role: "user", content: line } as never); return { text: "Nothing.", usd: 0.002, steps: [], state: s, drafts: [] } as never; });
  assert.deepEqual([got.more, got.raw, got.usd], ["", "Nothing.", 0.002]);
  assert.equal((state as { messages: unknown[] }).messages.length, 2, "原来的会话不动");
  console.log("ok: afterthought");
  process.exit(0);
})();
