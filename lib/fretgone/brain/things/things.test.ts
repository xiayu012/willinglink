// 目录、翻开的那一页、眼下走到哪了；加新的一样也过这几条。
import { inviteSaid, meetingSaid, surveySaid, voteSaid } from "./neighbors";
import assert from "node:assert/strict";
import { test } from "node:test";
import { PRICE } from "../brain";
import { deskTool } from "../desk";
import { stateCode } from "../law-search";
import RECORD from "@/workers/gmail/law-sweeps/state-complaint-office.mjs";
import { OFFICE_STATES } from "@/workers/gmail/state-office.mjs";
import { price } from "./price";
import { claimFile, type Row, said as claimSaid } from "./claim-file";
import { said } from "./emergency-repairs";
import { isPlanOpening } from "@/workers/gmail/emergency-repair.mjs";
import { sending } from "../hands/which-letter";
import { FORM_NAMES } from "../hands/form-guide";
import { courtForms } from "./court-forms";
import { ABOUT, insideFor, menu, readAbout, sendAs, startedBy, type Thing, THINGS } from "./index";
import { said as letterSaid } from "./letters";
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

test("索赔案卷走到哪了", () => {
  const row: Row = { verified: false, files: 0, review: null, amount: false, hoa: false, offer: false, draft: false, sent: false, unsure: false, replies: 0, agreement: false, signed: false, paid: false };
  assert.equal(claimSaid(undefined), "");
  assert.equal(claimSaid(row), "claim file opened; their email is not confirmed yet; 0 files added; no current review; nothing has been sent to the association; no association email saved, no proposal saved");
  assert.match(claimSaid({ ...row, verified: true, files: 1, review: "draft", amount: true, hoa: true, offer: true, draft: true }), /1 file added; the review suggests an amount; .*prepared and waits for their send/);
  assert.match(claimSaid({ ...row, review: "provider_unavailable", unsure: true }), /could not run; a send was tried/);
  assert.match(claimSaid({ ...row, sent: true, replies: 1 }), /sent to the association; 1 reply from the association/);
  assert.match(claimSaid({ ...row, paid: true }), /closed$/);
});

test("索赔案卷那一页替掉手的那一句目录", () => {
  assert.equal(claimFile.hand, "open_claim");
  assert.deepEqual(menu([{ name: "open_claim", first: "Old." }, { name: "read_about", first: "Read." }], [claimFile]), [`- claim_file: ${claimFile.line}`]);
});

test("十三样表：目录一行，翻开十三句，再翻开那一样；交没交照实说不知道", async () => {
  assert.deepEqual(menu([{ name: "fill_form", first: "Old." }, { name: "read_about", first: "Read." }]).filter((x) => x.startsWith("- court_forms")), [`- court_forms: ${courtForms.line}`]);
  const list = await readAbout("court_forms", "web:a");
  for (const form of FORM_NAMES) {
    assert.ok((list.how_it_goes as string[]).some((x) => x.startsWith(`${form}: `)), form);
    const one = await readAbout(form, "web:a");
    assert.match((one.how_it_goes as string[]).at(-1)!, new RegExp(`form ${form}\\)`), form);
    assert.match(String(one.where_it_stands), /we do not know/, form);
  }
  assert.match(String((await readAbout("urgent_stop", "web:a", THINGS, { urgent_stop: { act: "cut" } })).where_it_stands), /filled in this conversation \(act\)/);
  assert.equal(insideFor("fill_form", { form: "tow_court" })?.id, "tow_court");
  assert.equal(insideFor("fill_form", {}), undefined);
  assert.equal(insideFor("write_letter", { form: "tow_court" }), undefined);
});

test("拉邻居一起：四只手各一页，进度照库里的几格说，别人的看不到", async () => {
  const hands = ["ask_people", "hold_owner_vote", "call_board_meeting", "invite_person", ABOUT].map((name) => ({ name, first: "old." }));
  const lines = menu(hands).join("\n");
  for (const id of ["ask_people", "hold_owner_vote", "call_board_meeting", "invite_person"]) assert.match(lines, new RegExp(`- ${id}: `));
  assert.ok(!lines.includes("old."));
  assert.match(surveySaid([{ question: "Trees", stage: "open", close_at: "2027-01-12T20:00:00Z", how: "sign", homes: 3, answered: 2, yes: 2, enough: 10 }]), /2 of 3 homes on the page signed \(10 set as enough\)/);
  assert.match(voteSaid({ stage: "voting", meeting: "2027-01-20T19:00:00Z", homes: 40, voted: 7 }), /meeting 2027-01-20; 7 of 40/);
  assert.match(meetingSaid({ status: "pending", meeting_at: "2027-01-20", directors: 3, voted: 0 }), /no director contacted/);
  assert.match(inviteSaid([{ name: "Bo", ref: "sent", said: 0, out: false }]), /no answer yet/);
  for (const id of ["ask_people", "hold_owner_vote", "call_board_meeting", "invite_person"]) {
    const got = await readAbout(id, "sms:1") as { how_it_goes: string[]; where_it_stands: string };
    assert.ok(got.how_it_goes.length > 2);
    assert.equal(got.where_it_stands, "not started");
  }
});

test("信里写着链接的空、忘了说是开哪一样的：照样换上链接", () => {
  const got = startedBy(undefined, "Dear Directors,\n[board link]", "ab12cd34");
  assert.ok(got.starts === "emergency_repairs" && got.text.includes("/board/plan/ab12cd34"));
  assert.equal(startedBy(undefined, "Dear Board,").starts, undefined);
});

test("收费：照网站现在说的", () => {
  assert.match(price.page.join(" "), /\$1 per unit a month/);
  assert.ok(PRICE.includes("$1 per unit a month"));
  assert.ok(menu([{ name: "read_about", first: "Read." }]).includes(`- price: ${price.line}`));
});

test("州里部门那句说明里的州，跟查证资料对得上", () => {
  const text = deskTool({ type: "function", function: { name: "state_office", description: "", parameters: {} } }).function.description, listed = text.match(/\b[A-Z]{2}\b/g)!;
  const code = (name: string) => stateCode(name)!;
  const where = RECORD.where as Record<string, { none?: boolean }>;
  const offices = OFFICE_STATES.map(code), unchecked = Object.keys(where).filter((s) => !where[s].none && !OFFICE_STATES.includes(s)).map(code);
  assert.deepEqual([...listed].sort(), [...offices, ...unchecked].sort());
});
