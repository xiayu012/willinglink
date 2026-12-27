import assert from "node:assert/strict";
import { searchSamples } from "./law-search";
import { recallMoves } from "./moves";
import { searchWeb } from "./web";
import { openFile, searchProject } from "./project";

(async () => {
  process.env.AI_GATEWAY_API_KEY = "test";
  delete process.env.POSTGRES_URL;
  const row = { doc: "d", name: "n", state: "CA", kind: "ccr", url: "u", body: "pool rules", r: 0.5, d: 0.1 };
  const sql = (broken = false, empty = false) => (() => (broken ? Promise.reject(new Error("db down")) : Promise.resolve(empty ? [] : [row]))) as never;
  const down = (async () => { throw new Error("timeout"); }) as never;
  const up = (async () => new Response(JSON.stringify({ data: [{ embedding: [1, 0] }] }))) as never;
  // 样本：向量没通按词面查；库也坏了抛错；查过没有才是空。
  const words = await searchSamples("California", ["pool rules"], { sql: sql(), request: down });
  assert.deepEqual([words.length, words.wordsOnly], [1, true]);
  await assert.rejects(searchSamples("California", ["pool rules"], { sql: sql(true), request: up }), /failed/);
  await assert.rejects(searchSamples("California", ["pool rules"], { sql: sql(false, true), request: down }), /failed/);
  await assert.rejects(searchSamples("California", ["pool rules"], { request: up }), /failed/);
  assert.equal((await searchSamples("California", ["pool rules"], { sql: sql(false, true), request: up })).length, 0);

  // 招数库：连不上的库（本机没开的端口），什么都没拿到就说没查成。
  process.env.POSTGRES_URL = "postgres://x:x@127.0.0.1:1/x";
  const lost = await recallMoves("zzzzqqqq", "any");
  assert.match(String((lost as { error?: string }).error), /look-up failed/);
  delete process.env.POSTGRES_URL;

  // 搜网回了空话；老板档案读不到。
  const real = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({ choices: [{ message: { content: "" } }] }))) as never;
  assert.deepEqual((await searchWeb("pool rules")).out, { error: "search did not work just now" });
  globalThis.fetch = down;
  const none = await searchProject("qqqq" + "zzzz" + Date.now());
  assert.match(String(none.note), /look-up failed/);
  assert.match(String((await openFile("owner-words.md") as { error: string }).error), /look-up failed/);
  globalThis.fetch = real;
  console.log("ok: lookup-fail");
  process.exit(0);
})();
