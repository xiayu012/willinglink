import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { atHand, type Embed } from "./at-hand";
import { talk } from "./brain";

(async () => {
  // 假的向量：每个功能占一维，他的话落在 pet-rule 上、稍微沾一点 petition。
  const at = (id: string) => ALL_FEATURES.findIndex((f) => f.id === id);
  let calls = 0;
  const fake: Embed = async (texts) => {
    calls += 1;
    if (texts.length > 1) return texts.map((_, i) => texts.map((_x, k) => (k === i ? 1 : 0)));
    return [ALL_FEATURES.map((_, k) => (k === at("pet-rule") ? 0.9 : k === at("petition") ? 0.4 : 0))];
  };
  await assert.doesNotReject(async () => assert.deepEqual(await atHand("x", "", async () => { throw new Error("down"); }), []), "算不出来就不给");
  assert.deepEqual(await atHand("They fined me for my dog.", "", fake), ["pet-rule", "petition"]);
  await atHand("again", "again", fake);
  assert.equal(calls, 3, "功能那一份只算一次");
  assert.deepEqual(await atHand("  ", "", fake), []);
  // 聊了几轮：刚说的这一句单独找，排在前面，和整件事的轮流。
  const both: Embed = async (texts) => (texts.length > 1 ? fake(texts) : [ALL_FEATURES.map((_, k) => (texts[0] === "Can you call them?" ? (k === at("owner-request") ? 0.9 : 0) : k === at("pet-rule") ? 0.9 : k === at("petition") ? 0.4 : 0))]);
  assert.deepEqual(await atHand("They fined me for my dog.\nCan you call them?", "Can you call them?", both), ["owner-request", "pet-rule", "petition"]);

  // 进到引擎那一轮的附注里，只有原来目录的那几行；关掉就没有。
  let note = "";
  const engine = (async (x: { note: string }) => { note = x.note; return { text: "Ok.", usd: 0, steps: [], messages: [] }; }) as never;
  await talk(undefined, "They fined me for my dog.", { bare: true, engine, nearTools: async () => ["pet-rule", "no-such-thing"] }).catch(() => null);
  assert.ok(note.includes("<features>\npet-rule: ") && !note.includes("no-such-thing"), note);
  await talk(undefined, "They fined me for my dog.", { bare: true, engine, nearTools: async () => [] }).catch(() => null);
  assert.ok(!note.includes("<features>"));
  // 最像的走法也进附注；没有就不提。
  await talk(undefined, "They fined me for my dog.", { bare: true, engine, nearTools: async () => [], routes: async () => ["业主→董事会：要听证\n走到头：罚款撤销"] }).catch(() => null);
  assert.ok(note.includes("<similar_matters>\n业主→董事会：要听证"), note);
  await talk(undefined, "They fined me for my dog.", { bare: true, engine, nearTools: async () => [], routes: async () => [] }).catch(() => null);
  assert.ok(!note.includes("similar_matters"));
  console.log("at-hand ok");
  process.exit(0);
})();
