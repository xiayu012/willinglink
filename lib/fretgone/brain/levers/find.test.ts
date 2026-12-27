import assert from "node:assert/strict";
import { findLevers, type Vectors } from "./find";
import type { Lever } from "./types";

// 假向量：几个词各占一维。只测本州法条、重复只占一位、条数、门槛、算一次；找得准不准用 scripts/levers-check.ts 量。
const WORDS = ["fence", "fee", "record", "solar", "tow", ...Array.from({ length: 7 }, (_, i) => `way ${i}`)];
let computed = 0;
const near = async (texts: string[]) => {
  computed += texts.length;
  return texts.map((t) => {
    const v = WORDS.map((w) => (t.toLowerCase().includes(w) ? 1 : 0)), n = Math.hypot(...v) || 1;
    return v.map((x) => x / n);
  });
};
const held = new Map<string, number[]>();
const store: Vectors = {
  get: async (hashes) => new Map(hashes.flatMap((h) => (held.has(h) ? [[h, held.get(h) as number[]] as const] : []))),
  put: async (rows) => { for (const [h, v] of rows) held.set(h, v); },
};
const lever = (id: string, text: string, holds: Lever["holds"] = "anywhere"): Lever => ({ id, text, kind: "silence", needs: ["which state", "condo or single-family home", "the date you applied"], holds, from: ["test"] });
const levers = [
  lever("solar-silence", "A solar application left unanswered.", { California: { cite: "Civ. Code 714", url: "u", read: false } }),
  lever("fence-silence", "A fence application left unanswered."),
  ...Array.from({ length: 7 }, (_, i) => lever(`fee-${i}`, `Challenge a fee, way ${i}.`)),
];
const deps = { levers, near, store };

async function main() {
  const ca = await findLevers("my solar request is ignored", { state: "california", said: "I own a condo" }, deps);
  assert.equal(ca.levers[0].id, "solar-silence");
  assert.deepEqual(ca.levers[0].law, { state: "California", cite: "Civ. Code 714", url: "u", read: false, warning: "statute text not read; do not cite it as law" });
  assert.deepEqual(ca.levers[0].unknown, ["the date you applied"]);
  assert.ok(ca.usd > 0);

  const tx = await findLevers("my solar request is ignored", { state: "Texas", said: "" }, deps);
  assert.equal(tx.levers[0].id, "solar-silence");
  assert.equal(tx.levers[0].law, undefined);
  assert.match(tx.levers[0].depends ?? "", /not found for Texas/);

  const twins = await findLevers("tow", { state: "Ohio", said: "" }, { near, store, levers: [
    { ...lever("towed", "Get the tow money back, way 2."), from: ["towing"] },
    lever("sweep:towing", "A tow without signs, way 2.", { Ohio: { cite: "R.C. 1", url: "u", read: true } }),
    lever("other", "Another tow idea, way 1."),
  ] });
  assert.deepEqual(twins.levers.map((l) => l.id), ["towed", "other"]);
  assert.equal(twins.levers[0].law?.cite, "R.C. 1");

  // 本州备注（条文实际说到哪一步）要跟着招给到网站 AI：直接给的、从重复那条挪过来的都要带上。
  const noted = { Ohio: { cite: "R.C. 1", url: "u", read: true, note: "Condominiums only." } };
  const own = await findLevers("tow", { state: "Ohio", said: "" }, { near, store, levers: [lever("sweep:towing", "A tow without signs, way 2.", noted)] });
  assert.equal(own.levers[0].law?.note, "Condominiums only.");
  const moved = await findLevers("tow", { state: "Ohio", said: "" }, { near, store, levers: [{ ...lever("towed", "Get the tow money back, way 2."), from: ["towing"] }, lever("sweep:towing", "A tow without signs, way 2.", noted)] });
  assert.equal(moved.levers[0].law?.note, "Condominiums only.");

  assert.equal((await findLevers("something unrelated", { said: "" }, deps)).levers.length, 0);

  const unknown = await findLevers("solar", { said: "" }, deps);
  assert.equal(unknown.levers[0].depends, "depends on the state");
  assert.equal(unknown.levers[0].law, undefined);
  assert.equal(unknown.levers[0].unknown.length, 3);

  assert.equal((await findLevers("remove this fee", { said: "" }, deps)).levers.length, 5);

  const real = (await import("./find")).LEVERS.map((l) => l.id);
  for (const row of (await import("./same")).SAME_LEVERS) for (const id of row.split(" ")) assert.ok(real.includes(id), `same.ts 里的 ${id} 不在招里`);

  assert.match((await findLevers("solar fee tow", { said: "" }, deps)).weak ?? "", /may not fit/);
  assert.equal((await findLevers("my solar request is ignored", { said: "" }, deps)).weak, undefined);

  const before = computed;
  await findLevers("fence", { said: "" }, deps);
  assert.equal(computed, before + 1, "招的向量只算一次");

  const broken = await findLevers("fence", { said: "" }, { ...deps, near: async () => { throw new Error("down"); } });
  assert.equal(broken.levers.length, 0);
  assert.match(broken.none ?? "", /could not/);
  console.log("levers find ok");
}
void main();
