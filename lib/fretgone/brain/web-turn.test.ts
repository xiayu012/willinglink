import assert from "node:assert/strict";
import { test } from "node:test";
import { turnKeeper } from "./web-turn";

const fake = () => {
  const rows = new Map<string, string>();
  return {
    rows,
    open: async (id: string) => void rows.set(id, ""),
    save: async (id: string, detail: string) => void (rows.has(id) && rows.set(id, detail)),
    drop: async (id: string) => void rows.delete(id),
  };
};
const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

test("答完的存着，补的那句跟着存", async () => {
  const s = fake(), k = turnKeeper(ID, s);
  k.line({ t: "text", piece: "a" });
  await k.settled();
  assert.equal(s.rows.get(ID), "");
  k.line({ t: "done", text: "answer" });
  k.line({ t: "more", text: "also" });
  k.fail(); // 答完以后出错，答案留着
  await k.settled();
  assert.deepEqual(JSON.parse(s.rows.get(ID) ?? ""), { done: { t: "done", text: "answer" }, more: { t: "more", text: "also" } });
});

test("没答成、半路出错都划掉", async () => {
  for (const end of ["failed", "throw"]) {
    const s = fake(), k = turnKeeper(ID, s);
    if (end === "failed") k.line({ t: "failed" });
    else k.fail();
    await k.settled();
    assert.equal(s.rows.size, 0);
  }
});

test("没带编号、编号不像样的不记", async () => {
  const s = fake(), k = turnKeeper("x' or 1=1", s);
  k.line({ t: "done" });
  await k.settled();
  assert.equal(s.rows.size, 0);
});
