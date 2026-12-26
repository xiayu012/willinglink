import assert from "node:assert/strict";
import { BY_REF, BY_REFERENCE, noteLetterTap } from "./letter-tap";

// 没人见过的案号记下；已经有案子的不记。每张案子表都查到，案号和浏览器号只当参数传。
const calls: { q: string; v: unknown[] }[] = [];
const sql = (rows: unknown[]) => ({ unsafe: (q: string, v: unknown[]) => { calls.push({ q, v }); return Promise.resolve(rows); } }) as never;
async function main() {
  assert.equal(await noteLetterTap(sql([{ id: 1 }]), "abc12345", "v1"), true);
  assert.equal(await noteLetterTap(sql([]), "abc12345", "v2"), false);
  assert.deepEqual(calls[1].v, ["abc12345", "v2"]);
  for (const t of BY_REFERENCE) assert.ok(calls[0].q.includes(`fretgone.${t} where reference = $1`), t);
  for (const t of BY_REF) assert.ok(calls[0].q.includes(`fretgone.${t} where ref = $1`), t);
  assert.ok(!calls[0].q.includes("abc12345"));
  console.log("letter tap ok");
}
void main();
