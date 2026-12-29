import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { CourtForm } from "@/lib/fretgone/features/types";
import { fillForm } from "@/workers/gmail/court-forms.mjs";
import { isoDate, run, saidDate } from "./fill-form";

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

  assert.match(String((await call({})).error), /nothing they said/);
  assert.deepEqual((await run({ facts: {} }, ctx)).missing, ["form"]);

  // 他没打过的一样都不上表：那一处空着、报出来，别的照写。
  const odd = async (more: Record<string, unknown>, text: RegExp, key: string, why: RegExp) => {
    const got = await call({ ...facts, ...more }), all = JSON.stringify((got.forms as CourtForm[]).map((f) => f.values));
    assert.doesNotMatch(all, text, key);
    assert.ok((got.left as string[]).includes(key) || key === "", `${key} ${got.left}`);
    assert.match(String(got.not_used), why);
    await fillable(got.forms as CourtForm[]);
  };
  await odd({ other: "Patrick Doe" }, /Patrick/, "protection_order.other", /never typed this: Patrick Doe/);
  await odd({ incidents: 'On March 3 he said "I will kill you".' }, /kill you/, "incidents*", /I will kill you/);
  // 他没打过的日子（“昨天”算出来的）留在表上，告诉 AI 由它定。
  const dated = await call({ incidents: "On March 3 he pounded on my door. On December 26, 2026 he came back." });
  assert.match(JSON.stringify(dated.forms), /December 26, 2026 he came back/);
  assert.match(String(dated.not_used), /never wrote the date December 26, 2026/);
  // 他说了“昨天”，写成昨天的日期：照留，不另说；写成别的日子照旧说。
  for (const word of ["Yesterday he came back.", "他昨天又来了。"]) {
    const near = async (day: string) => call({ incidents: `On March 3 he pounded on my door. On ${day} he came back.` }, { key: "web:v1", said: `${said} ${word}` });
    const yes = await near("December 26, 2026"), no = await near("December 20, 2026");
    assert.match(JSON.stringify(yes.forms), /December 26(?:, 2026)? he came back/);
    assert.ok(!String(yes.not_used ?? "").includes("December 26"), String(yes.not_used));
    assert.match(String(no.not_used), /never wrote the date December 20, 2026/);
  }
  // 他说的不是英文：引号里是译文，对不上原字也留着。
  const zh = await call({ incidents: 'He said "I will kill you".' }, { key: "web:v1", said: `${said} 他说我要杀了你。` });
  assert.match(JSON.stringify(zh.forms), /I will kill you/);
  assert.ok(!String(zh.not_used ?? "").includes("kill you"));
  await odd({ police: "report 99-55555" }, /55555/, "", /55555/);
  await odd({ incidents: "他砸我的门" }, /砸/, "incidents", /English/);
  assert.match(String((await call({ ...facts, state: "Oregon" })).error), /not Oregon/);
  assert.deepEqual((await call(facts, { key: "web:v1", said: said.replace("Tacoma, Washington", "a small town") })).missing, ["state"]);
  assert.match(String((await call({ ...facts, relation: "my ex husband" })).error), /domestic|family|partner/i);

  const wa = await call(facts);
  assert.equal(wa.filled, true);
  assert.deepEqual([wa.left, wa.not_used], [[], undefined]);
  assert.ok((wa.forms as CourtForm[]).every((f) => !f.open));
  assert.equal(wa.filed_by_us, false);
  await fillable(wa.forms as CourtForm[]);

  const ca = await call({ ...facts, state: "California", county: "Orange", venue: "live", now: true }, { key: "web:v1", said: said.replace("Tacoma, Washington", "Irvine, California, Orange County") });
  const forms = ca.forms as CourtForm[];
  assert.ok(forms.some((f) => f.file === "ch100.pdf"));
  assert.ok(ca.filing);
  assert.ok((ca.left as string[]).includes("street"));
  assert.deepEqual(ca.ticked, ["now"]);
  await fillable(forms);

  // 没有可填原件的州：照实说没填，给陈述。
  const tx = await call({ ...facts, state: "Texas" }, { key: "web:v1", said: said.replace("Washington", "Texas") });
  assert.equal(tx.forms, undefined);
  assert.match(String(tx.document), /Pat Doe/);

  assert.equal(saidDate("on 5/2 and June 9th", "2026-05-02"), true);
  assert.equal(saidDate("on 5/2 and June 9th", "2026-06-09"), true);
  assert.equal(saidDate("on June 19", "2026-06-01"), false);

  const rsaid = "I live in Palm Breeze Community Association in San Diego, California. I asked in writing on May 2 for the meeting minutes, bank statements, contracts and the reserve study. Nothing came.";
  const rfacts = { hoaName: "Palm Breeze Community Association", records: ["meeting minutes", "bank statements", "contracts", "reserve study"], first_request_on: "2026-05-02" };
  const rec = (f: Record<string, unknown>, s = rsaid) => run({ form: "records_small_claims", facts: f }, { key: "web:v1", said: s }, now);
  assert.match(String((await rec({})).error), /nothing they said/);
  const undated = await rec({ ...rfacts, first_request_on: "2026-04-02" });
  assert.match(String(undated.not_used), /never gave this date/);
  assert.ok((undated.left as string[]).includes("first_request_on") && !JSON.stringify(undated.forms).includes("04/02/2026"));
  assert.ok(JSON.stringify(undated.forms).includes("[the date you first asked in writing]"));
  await fillable(undated.forms as CourtForm[]);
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
  assert.match(String((await rec({ ...rfacts, name: "Tim Sorensen" }, rsaid2)).not_used), /name: they never typed this/);
  // 材料包那几种：清单按条给；日子只写他说过的、发生过的。
  const packetFacts = { state: "Arizona", hoaName: "Sunset HOA", issues: ["refused records"], fix: "release them", name: "Jane Roe" };
  const packetCtx = { key: "vid:t", said: "Arizona. Sunset HOA refused records, release them. I am Jane Roe." };
  const paper = await run({ form: "binding_order", facts: packetFacts }, packetCtx);
  assert.ok(String(paper.document).includes("Sunset HOA"));
  assert.match(String((await run({ form: "binding_order", facts: { ...packetFacts, issues: ["refused records on May 2"] } }, packetCtx)).document), /refused records on May 2/);
  // 日子只写他说过的、发生过的；说过日子没说年份的，年份去掉。
  const when = async (facts: string, said: string) => String((await run({ form: "urgent_stop", facts: { state: "Arizona", act: "cut trees", facts } }, { key: "", said: `Arizona. ${said}` }, now)).document);
  assert.match(await when("It began December 10, 2026.", "towed on December 10"), /It began December 10\./);
  assert.match(await when("They are open 24/7.", "open 24/7"), /open 24\/7/);
  console.log("fill-form ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
