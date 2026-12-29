// 目录、翻开的那一页、眼下走到哪了；加新的一样也过这几条。
import assert from "node:assert/strict";
import { test } from "node:test";
import { said } from "./emergency-repairs";
import { menu, readAbout, type Thing, THINGS } from "./index";

test("每样都有目录一句和一页说明，编号不重", () => {
  const one: Thing = { id: "photos", hand: "photo_record", line: "Who needs it.", page: [] };
  assert.deepEqual(menu([{ name: "write_letter", first: "Write." }, { name: "photo_record", first: "Old line." }, { name: "read_about", first: "Read." }], [one]), ["- Write.", "- photos: Who needs it."]);
  assert.equal(new Set(THINGS.map((t) => t.id)).size, THINGS.length);
  for (const t of THINGS) assert.ok(/^[a-z_]+$/.test(t.id) && t.line.length > 40 && t.line.length < 260 && t.page.length > 1, t.id);
});

test("翻开：那一页加上现查的情况；没有这一样、查不到都照实说", async () => {
  const one: Thing = { id: "x", line: "", page: ["how"], now: async (key) => (key === "web:a" ? "sent" : "") };
  assert.deepEqual(await readAbout("x", "web:a", [one]), { about: "x", how_it_goes: ["how"], where_it_stands: "sent" });
  assert.equal((await readAbout("x", "web:b", [one])).where_it_stands, "not started");
  assert.equal((await readAbout("x", "", [{ ...one, now: async () => { throw new Error("down"); } }])).where_it_stands, "we could not look that up just now");
  assert.match(String((await readAbout("y", "", [one])).error), /there is: x/);
});

test("紧急维修走到哪了", () => {
  const row = { status: "proposed", directors: 3, approved: 0, vendors: 0, owners: 0 };
  assert.equal(said(undefined, false), "");
  assert.match(said(undefined, true), /may not have been sent/);
  assert.equal(said(row, true), "the letter went to 3 directors; still to come: a director's approval, a repair company, the list of owners");
  assert.equal(said({ ...row, status: "active" }, true), "it is on");
});
