import "../../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { talk } from "../brain";
import { findFlow, ourWay } from "./flow";

(async () => {
  // 按意思找：过线的近的在前；一个都不过线就是空的。
  const flows = [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }];
  const v: Record<string, number[]> = { A: [0.7, 0], B: [0.9, 0], C: [0.2, 0], q: [1, 0] };
  const deps = { flows, near: async (t: string[]) => t.map((x) => v[x]), store: { get: async () => new Map<string, number[]>(), put: async () => {} } };
  assert.deepEqual((await findFlow("q", deps)).map((x) => x.id), ["b", "a"]);
  // 过不了门的换下一个；没有就说没有；查不成照实说。
  const find = async () => [{ id: "b", score: 0.9 }, { id: "a", score: 0.7 }];
  assert.deepEqual(await ourWay("x", (id) => id === "b", (id) => ({ whole: id }), find), { out: { whole: "a" }, id: "a", score: 0.7 });
  assert.deepEqual((await ourWay("x", () => "no", () => null, find)).out, { note: "nothing close" });
  assert.deepEqual((await ourWay("x", () => false, () => null, async () => [])).out, { note: "nothing close" });
  assert.deepEqual((await ourWay("x", () => false, () => null, async () => { throw new Error("down"); })).out, { error: "the look-up failed, call it once more" });

  // 访客那条路的工具单里有它；开关关掉、不走天然那条路都没有。
  const names = async (options: object) => {
    let got: string[] = [];
    await talk(undefined, "My fence.", { ...options, call: (async (a: { tools: { function: { name: string } }[] }) => { got = a.tools.map((t) => t.function.name); return { message: { role: "assistant", content: "ok" }, usd: 0 }; }) as never });
    return got;
  };
  const visitor = await names({ natural: true });
  assert.equal(visitor[visitor.indexOf("read_sample_documents") + 1], "read_our_way");
  assert.ok(!(await names({})).includes("read_our_way"));
  process.env.FRETGONE_OUR_WAY = "0";
  assert.ok(!(await names({ natural: true })).includes("read_our_way"));
  console.log("ok: flow");
})();
