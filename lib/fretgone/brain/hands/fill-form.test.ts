import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { CourtForm } from "@/lib/fretgone/features/types";
import { fillForm } from "@/workers/gmail/court-forms.mjs";
import { isoDate, run, saidDate, madeUpDate } from "./fill-form";

// 交出去的每一格都要真能写进官方原件（文件在 public/forms，浏览器取的就是这些）。
async function fillable(forms: CourtForm[]) {
  for (const f of forms) await fillForm(await readFile(`public/forms/${f.file.includes("/") ? f.file : `ca/${f.file}`}`), f.values);
}
const now = new Date("2026-12-27T18:00:00Z");

(async () => {
  const said = 'I am Dana Whitfield in Tacoma, Washington. My neighbor Pat Doe came to my door on March 3 and pounded on it, yelling "you will regret this", until we called the sheriff, report 24-11873. I want him to stay away from my house and stop contacting me.';
  const ctx = { key: "web:v1", said };
  const facts = { state: "Washington", name: "Dana Whitfield", other: "Pat Doe", relation: "neighbor", incidents: 'On March 3 he pounded on my door and yelled "you will regret this".', police: "Sheriff report 24-11873", asks: ["contact", "away"] };
  const call = (f: Record<string, unknown>, c = ctx) => run({ form: "protection_order", facts: f }, c, now);

  const empty = await call({});
  assert.deepEqual(empty.missing, ["state", "incidents", "name", "other", "asks"]);
  assert.ok((empty.fields as { key: string }[]).some((x) => x.key === "relation"));
  assert.deepEqual((await run({ facts: {} }, ctx)).missing, ["form"]);

  // 他没打过的一样都不上表。
  assert.match(String((await call({ ...facts, other: "Patrick Doe" })).error), /never typed this other/);
  assert.match(String((await call({ ...facts, incidents: 'He said "I will kill you".' })).error), /I will kill you/);
  assert.match(String((await call({ ...facts, police: "report 99-55555" })).error), /55555/);
  assert.match(String((await call({ ...facts, incidents: "He came on [date]." })).error), /blank/);
  assert.match(String((await call({ ...facts, incidents: "他砸我的门" })).error), /English/);
  assert.match(String((await call({ ...facts, state: "Oregon" })).error), /not Oregon/);
  assert.deepEqual((await call(facts, { key: "web:v1", said: said.replace("Tacoma, Washington", "a small town") })).missing, ["state"]);
  assert.match(String((await call({ ...facts, relation: "my ex husband" })).error), /domestic|family|partner/i);

  const wa = await call(facts);
  assert.equal(wa.filled, true);
  assert.equal(wa.filed_by_us, false);
  await fillable(wa.forms as CourtForm[]);

  const ca = await call({ ...facts, state: "California", county: "Orange", venue: "live", now: true }, { key: "web:v1", said: said.replace("Tacoma, Washington", "Irvine, California, Orange County") });
  const forms = ca.forms as CourtForm[];
  assert.ok(forms.some((f) => f.file === "ch100.pdf"));
  assert.ok(ca.filing);
  assert.ok((ca.not_filled as { key: string }[]).some((x) => x.key === "street"));
  assert.equal((ca.ticked_for_them as string[]).length, 1);
  await fillable(forms);

  // 没有可填原件的州：照实说没填，给陈述。
  const tx = await call({ ...facts, state: "Texas" }, { key: "web:v1", said: said.replace("Washington", "Texas") });
  assert.equal(tx.filled, false);
  assert.match(String(tx.statement), /Pat Doe/);

  assert.equal(saidDate("on 5/2 and June 9th", "2026-05-02"), true);
  assert.equal(saidDate("on 5/2 and June 9th", "2026-06-09"), true);
  assert.equal(saidDate("on June 19", "2026-06-01"), false);

  const rsaid = "I live in Palm Breeze Community Association in San Diego, California. I asked in writing on May 2 for the meeting minutes, bank statements, contracts and the reserve study. Nothing came.";
  const rfacts = { hoaName: "Palm Breeze Community Association", records: ["meeting minutes", "bank statements", "contracts", "reserve study"], first_request_on: "2026-05-02" };
  const rec = (f: Record<string, unknown>, s = rsaid) => run({ form: "records_small_claims", facts: f }, { key: "web:v1", said: s }, now);
  assert.deepEqual((await rec({})).missing, ["hoaName", "records", "first_request_on"]);
  assert.match(String((await rec({ ...rfacts, first_request_on: "2026-04-02" })).error), /never gave this date/);
  assert.match(String((await rec(rfacts, rsaid.replace("California", "Nevada").replace("San Diego, ", ""))).error), /California's/);
  assert.match(String((await run({ form: "records_small_claims", facts: { ...rfacts, first_request_on: "2026-12-22" } }, { key: "web:v1", said: rsaid.replace("May 2", "December 22") }, now)).error), /still has until/);
  const ok = await rec(rfacts);
  const made = ok.forms as CourtForm[];
  assert.deepEqual(made.map((f) => f.file), ["sc100.pdf", "sc107.pdf", "mc025.pdf", "sc104.pdf", "fw001.pdf"]);
  await fillable(made);
  // 模型给的写法：清单是一句话，日期照他的说法。
  const loose = await rec({ hoaName: rfacts.hoaName, records: "meeting minutes, bank statements, contracts and the reserve study", first_request_on: "May 2" });
  assert.equal(loose.filled, true);
  assert.equal((loose.forms as CourtForm[]).length, 5);
  // 没发生过的第二封信和期限不上表，也不挡住整套。
  const extra = await rec({ ...rfacts, final_request_on: "2026-12-27", final_due: "2027-01-06" });
  assert.equal(extra.filled, true);
  assert.ok(!JSON.stringify(extra.forms).includes("12/27/2026") && !JSON.stringify(extra.forms).includes("01/06/2027"));
  assert.equal(isoDate("12/30", "2026-12-27"), "2025-12-30");
  assert.equal(isoDate("2 May 2025", "2026-12-27"), "2025-05-02");
  const rsaid2 = `My name is Tom Sorensen. ${rsaid}`;
  const named = (await rec({ ...rfacts, name: "Tom Sorensen" }, rsaid2)).forms as CourtForm[];
  assert.equal(named[0].values["SC-100[0].Page2[0].List1[0].Item1[0].PlaintiffName1[0]"], "Tom Sorensen");
  assert.match(String(named[0].values["SC-100[0].Page3[0].List3[0].Lic[0].FillField1[0]"]), /made 1 written request \(/);
  await fillable(named);
  assert.match(String((await rec({ ...rfacts, name: "Tim Sorensen" }, rsaid2)).error), /never typed this name/);
  // 材料包那几种：清单按条给；日子只写他说过的、发生过的。
  const packetFacts = { state: "Arizona", hoaName: "Sunset HOA", issues: ["refused records"], fix: "release them", name: "Jane Roe" };
  const packetCtx = { key: "vid:t", said: "Arizona. Sunset HOA refused records, release them. I am Jane Roe." };
  const paper = await run({ form: "binding_order", facts: packetFacts }, packetCtx);
  assert.ok(String(paper.document).includes("Sunset HOA"));
  assert.match(String((await run({ form: "binding_order", facts: { ...packetFacts, issues: "refused records and fined me" } }, packetCtx)).error), /one item each/);
  assert.match(String((await run({ form: "binding_order", facts: { ...packetFacts, issues: ["refused records on May 2"] } }, packetCtx)).error), /never gave/);
  assert.equal(madeUpDate("towed on December 10", "when", "December 10", "2026-12-27"), undefined);
  assert.match(String(madeUpDate("it is 2027-03-01", "when", "2027-03-01", "2026-12-27")), /has not come/);
  assert.equal(madeUpDate("open 24/7", "facts", "open 24/7", "2026-12-27"), undefined);
  console.log("fill-form ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
