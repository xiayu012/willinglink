import assert from "node:assert/strict";
import { courtBook, description, name, parameters, photoRecord, type Ctx, type Deps } from "./photo-record";

(async () => {
  const started: unknown[][] = [];
  const open = new Set<string>();
  const deps: Deps = {
    isOpen: async (email, about) => open.has(`${email}|${about}`),
    start: async (body, ip, team, vid) => { started.push([body, ip, team, vid]); open.add(`${body.email}|${(body.answers as { act: string }).act}`); },
  };
  const ctx: Ctx = { key: "web:v1", said: "I am Ana, ana@example.com. A truck keeps blocking my driveway, Florida.", ip: "1.2.3.4", team: false };
  const ask = { about: "A truck blocking my driveway", state: "florida", association: "Palm HOA", their_name: "Ana", their_email: "Ana@example.com" };
  assert.equal(name, "photo_record");
  assert.match(description, /^Keep a dated photo record/);
  assert.deepEqual([...parameters.required], ["about", "state", "their_name", "their_email"]);

  assert.deepEqual((await photoRecord({}, ctx, deps)).missing, ["about", "state", "their_name", "their_email"]);
  assert.equal((await photoRecord({ ...ask, state: "FL" }, ctx, { isOpen: async () => true, start: async () => {} })).already_open, true);
  assert.deepEqual((await photoRecord({ ...ask, state: "Narnia" }, ctx, deps)).missing, ["state"]);
  assert.match(String((await photoRecord({ ...ask, about: "The [item] on my lawn" }, ctx, deps)).error), /blank/);
  // AI 编的邮箱不发。
  assert.match(String((await photoRecord({ ...ask, their_email: "bob@example.com" }, ctx, deps)).error), /never gave this address/);
  assert.equal(started.length, 0);

  assert.deepEqual(await photoRecord(ask, ctx, deps), { sent: true, sent_to: "ana@example.com", camera_link: "in that email", others_contacted: 0 });
  assert.deepEqual(started[0], [{ kind: "record", answers: { state: "Florida", act: "A truck blocking my driveway", rule: "", hoaName: "Palm HOA", home: "" }, name: "Ana", email: "ana@example.com" }, "1.2.3.4", false, "v1"]);
  // 同一件事不开第二本。
  assert.deepEqual(await photoRecord(ask, ctx, deps), { sent: false, already_open: true, sent_to: "ana@example.com" });
  assert.equal(started.length, 1);
  // 邮件渠道：寄件地址算他给的；没有浏览器号。
  const byMail = await photoRecord({ ...ask, about: "Noise at night", their_email: "cy@example.com", their_name: "Cy" }, { ...ctx, key: "email:cy@example.com", said: "noise again" }, deps);
  assert.deepEqual([byMail.sent, started[1][3]], [true, null]);
  // 底下拒绝（超了每天的次数等），原话退回去。
  assert.equal((await photoRecord({ ...ask, about: "Trash bins" }, ctx, { ...deps, start: async () => { throw new Error("Please try again tomorrow."); } })).error, "Please try again tomorrow.");
  // 开哪种证据册看这件事用的哪张表。
  assert.equal(courtBook("records_small_claims", {}), undefined);
  const harass = courtBook("protection_order", { other: "my neighbor Dan Roe" })!;
  assert.deepEqual(harass, { book: "harassment", other: "Dan Roe" });
  assert.deepEqual(courtBook("records_small_claims", {}, harass), harass);
  assert.deepEqual(courtBook("court_window", { kind: "harassment" }, harass), harass);
  assert.deepEqual(courtBook("protection_order", {}, harass), harass);
  assert.equal(courtBook("tow_report", {}, harass), undefined);
  assert.deepEqual(courtBook("urgent_stop", {}, harass), { book: "urgent-stop" });
  started.length = 0;
  const h = await photoRecord({ ...ask, about: "Notes left on my door" }, { ...ctx, court: harass }, deps);
  assert.deepEqual([h.court_book, h.photos_come_back_here], ["harassment", false]);
  const body = started[0][0] as unknown as { kind: string; about: string; answers: { other: string } };
  assert.deepEqual([body.kind, body.about, body.answers.other], ["harassment", "Notes left on my door", "Dan Roe"]);
  const u = await photoRecord({ ...ask, about: "Cutting down the trees by the creek" }, { ...ctx, court: { book: "urgent-stop" } }, deps);
  assert.equal(u.court_book, "urgent-stop");
  assert.equal((started[1][0] as unknown as { kind: string }).kind, "urgent-stop");
  console.log("ok: photo-record");
})();
