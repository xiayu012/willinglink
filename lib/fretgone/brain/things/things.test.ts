// 目录、翻开的那一页、眼下走到哪了；加新的一样也过这几条。
import assert from "node:assert/strict";
import { test } from "node:test";
import { said } from "./emergency-repairs";
import { menu, readAbout, type Thing, THINGS } from "./index";
import { photoRecord, said as photos } from "./photo-record";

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

test("拍照存证：目录用自己那一句顶掉手的说明", () => {
  const list = menu([{ name: "photo_record", first: "Old line." }, { name: "read_about", first: "Read." }]);
  assert.ok(list.includes(`- photo_record: ${photoRecord.line}`));
  assert.ok(!list.includes("- Old line."));
});

test("照片走到哪了", () => {
  const row = { kind: "record", about: "A truck  in my driveway", closed: false, opened: new Date("2026-12-20T20:00:00Z"), photos: 0, latest: null, asked: 0, answered: 0 };
  assert.match(photos([], true), /cannot be seen from here/);
  assert.equal(photos([], false), "");
  assert.equal(photos([row], true), 'their own photo record about "A truck in my driveway", opened Dec 20, 2026; the link was emailed and no photo from them has come in');
  assert.equal(photos([{ ...row, kind: "harassment", photos: 1, latest: new Date("2026-12-21T20:00:00Z"), asked: 2, answered: 1, closed: true }], false), 'a court evidence book for a protection order about "A truck in my driveway", opened Dec 20, 2026; 1 photo from them, the latest on Dec 21, 2026; 2 neighbors asked, 1 answered; they closed it');
  assert.match(photos([{ ...row, kind: "" }], false), /^a court evidence book to stop work/);
});

test("没有库连接：拍照存证的现况不瞎说", async () => {
  const was = process.env.POSTGRES_URL;
  delete process.env.POSTGRES_URL;
  try { assert.equal((await readAbout("photo_record", "web:a")).where_it_stands, "not started"); } finally { if (was !== undefined) process.env.POSTGRES_URL = was; }
});
