import assert from "node:assert/strict";
import { talk } from "./brain";
import { freeThought } from "./free-thought";

(async () => {
  assert.equal(freeThought(undefined), undefined);
  assert.equal(freeThought("opus"), undefined);
  assert.equal(freeThought("constructor"), undefined);
  const sent: { system: string; note: string; messages: { content: string | null }[]; tools: unknown[] }[] = [];
  const call = (async (a: (typeof sent)[number]) => { sent.push(a); return { message: { role: "assistant", content: "Ask which rule lets one director do this. See § 99.999." }, usd: 0.01 }; }) as never;
  const freely = freeThought("terra", call)!;
  const notes: string[] = [];
  const engine = (async (a: { note: string }) => { notes.push(a.note); return { text: "Under § 99.999 he cannot. Ask the board which rule he relies on.", usd: 0.001, timing: { tools: [] } }; }) as never;
  const never = (async () => null) as never;
  const said = "A director told my children they cannot play in the common area.";
  const base = { channel: "web" as const, bare: true, engine, call: never, pick: never, fill: never, routes: async () => [], nearTools: async () => [] };
  const got = await talk(undefined, said, { ...base, freely });
  // 第一个模型眼前只有他的话。
  assert.deepEqual([sent[0].system, sent[0].note, sent[0].tools.length, sent[0].messages.map((m) => m.content)], ["", "", 0, [said]]);
  assert.ok(notes[0].includes("<first_thoughts>\nAsk which rule lets one director do this."));
  assert.ok(got!.usd >= 0.011 - 1e-9);
  // 它随口说的条号没人读过，回话里照样留不住。
  assert.ok(!got!.text.includes("99.999"), got!.text);
  // 它没答上，照常回话；不带开关的一个字不多。
  await talk(undefined, said, { ...base, freely: async () => { throw new Error("down"); } });
  await talk(undefined, said, base);
  assert.ok(notes.slice(1).every((n) => !n.includes("first_thoughts")));
  console.log("ok: free-thought");
  process.exit(0);
})();
