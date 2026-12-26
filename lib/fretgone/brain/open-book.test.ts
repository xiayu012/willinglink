import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { openPage, toOpen } from "./open-book";

const page = openPage("board-conduct");
assert.match(page, /^board-conduct: A board member/);
assert.match(page, /Write to the whole board, not to that person[\s\S]*Its letter:\nTo the Board of Directors[\s\S]*acting with the authority of the board/);
assert.equal(openPage("no-such"), "");
// 每个功能都翻得开，不抛错，不超长。
for (const f of ALL_FEATURES as { id: string }[]) { const p = openPage(f.id); assert.ok(p.startsWith(`${f.id}: `) && p.length <= 5000, f.id); }
assert.deepEqual(toOpen([{ id: "a" }]), []);
assert.deepEqual(toOpen(undefined), []);
assert.deepEqual(toOpen(["a", "b", "c", "d"].map((id) => ({ id }))), ["a", "b", "c"]);
console.log("ok: open-book");
