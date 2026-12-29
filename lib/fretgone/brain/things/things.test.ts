// 目录、翻开的那一页、眼下走到哪了；加新的一样也过这几条。
import assert from "node:assert/strict";
import { test } from "node:test";
import { said } from "./emergency-repairs";
import { isPlanOpening } from "@/workers/gmail/emergency-repair.mjs";
import { sending } from "../hands/which-letter";
import { menu, readAbout, sendAs, startedBy, type Thing, THINGS } from "./index";
import { said as letterSaid } from "./letters";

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

test("开紧急维修的信：AI 写，链接和编号由代码加，收信程序认得", () => {
  const got = startedBy("emergency_repairs", "Approve it here: [board link]\n\nThank you,\n[Your name]", "ab12cd34");
  assert.match(got.text, /here: https:\/\/fretgone\.com\/board\/plan\/ab12cd34\n\nThank you/);
  assert.match(startedBy("emergency_repairs", "Dear directors,", "ab12cd34").text, /directors,\n\nhttps/);
  assert.deepEqual(startedBy("letter", "x"), { text: "x" });
  assert.deepEqual(startedBy(undefined, "x"), { text: "x" });
  const as = sendAs(got)!;
  assert.ok(isPlanOpening(`${as.before}Emergencies without an officer on call${as.after}`));
  assert.equal(as.cc, "contact@fretgone.com");
  assert.equal(sendAs({ starts: "emergency_repairs", ref: "../x" }), undefined);
});

test("开紧急维修的信：下一回改了字，编号不变；叫我们代寄会说不行", async () => {
  const desk = sending([]);
  desk.wrote("a", { to: "directors", subject: "Plan", text: "Go to [board link] please.", starts: "emergency_repairs" });
  const [x] = desk.drafts(), past = [{ role: "assistant" as const, content: [{ type: "tool-call" as const, toolCallId: "a", toolName: "write_letter", input: { ...x } }] }];
  const next = sending(past);
  next.changed("b", { letter: "Plan", old_words: "please.", new_words: "soon: [board link]" });
  const [y] = next.drafts();
  assert.equal(y.ref, x.ref);
  assert.equal(y.text.split(`plan/${x.ref}`).length, 3);
  assert.match(JSON.stringify(await next.send({}, { ready: { to: ["a@b.co"], name: "A", email: "c@d.co" } })), /own mailbox/);
});

test("信走到哪了", () => {
  assert.equal(letterSaid([], 0), "");
  assert.match(letterSaid([], 1), /may not have been sent/);
  assert.match(letterSaid([{ subject: "Roof", stage: "waiting", follow_due: "2027-01-10" }], 1), /"Roof": sent; we look for an answer until 2027-01-10/);
});
