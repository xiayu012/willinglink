import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { CourtForm } from "@/lib/fretgone/features/types";
import { fillForm } from "@/workers/gmail/court-forms.mjs";
import { onTopic, tripSheet } from "@/workers/gmail/court-trip.mjs";
import { fillFormTool, run } from "./fill-form";
import { FILING_FORMS } from "./filing";

const now = new Date("2026-12-27T18:00:00Z");

(async () => {
  for (const f of FILING_FORMS) assert.ok((fillFormTool.function.parameters.properties.form.enum as string[]).includes(f), f);

  const said = "I am Dana Whitfield at 12 Elm Way in Fresno, California. The Elm Way HOA owes me $11,000 for the roof repair they approved on May 2. I asked in writing on June 9 to be paid and got nothing. I have the invoice and the meeting minutes.";
  const facts = { state: "California", name: "Dana Whitfield", home: "12 Elm Way", other: "Elm Way HOA", amount: "11000", why: "They approved paying me back for the roof repair and have not paid.", when: "May 2", asked: "in writing on June 9", proof: ["the invoice", "the meeting minutes"] };
  const call = (form: string, f: Record<string, unknown>, s = said) => run({ form, facts: f }, { key: "web:v1", said: s }, now);

  assert.deepEqual((await call("small_claims", {})).missing, ["state", "name", "other", "amount", "why", "asked"]);
  assert.match(String((await call("small_claims", { ...facts, amount: "12000" })).error), /never gave this amount/);
  assert.match(String((await call("small_claims", { ...facts, asked: "on July 4" })).error), /never gave/);
  assert.match(String((await call("small_claims", { ...facts, proof: "the invoice" })).error), /list/);
  assert.match(String((await call("small_claims", { ...facts, amount: "13000" }, said.replace("11,000", "13,000"))).error), /12,500/);
  assert.match(String((await call("small_claims", facts, `${said} Then they sued me.`)).error), /being sued/);

  const ca = await call("small_claims", facts);
  const forms = ca.forms as CourtForm[];
  assert.deepEqual(forms.map((f) => f.file), ["sc100.pdf", "sc104.pdf", "fw001.pdf"]);
  assert.equal(ca.court, undefined);
  for (const f of forms) await fillForm(await readFile(`public/forms/ca/${f.file}`), f.values);
  assert.equal(forms[0].values["SC-100[0].Page3[0].List3[0].Lib[0].Date2[0]"], "05/02/2026");

  // 别的州：没有官方电子表，出书面陈述；县名给了才查窗口。
  const tx = said.replace("Fresno, California", "Austin, Texas");
  const small = await call("small_claims", { ...facts, state: "Texas" }, tx);
  assert.match(String(small.document), /SMALL CLAIMS STATEMENT[\s\S]*Amount: \$11,000[\s\S]*1\. the invoice/);
  assert.ok((small.court as { not_looked_up?: string }).not_looked_up);

  // why、when 是小额那张的：这张不认得，不填，先告诉它这张要什么。
  const { why: _why, when: _when, ...ask } = facts;
  assert.match(String((await call("court_claim", { ...facts, state: "Texas" }, tx)).error), /no fact named why, when/);
  const claim = await call("court_claim", { ...ask, state: "Texas", events: ["The HOA approved the repair on May 2."], orders: ["Pay what it approved."] }, tx);
  assert.match(String(claim.document), /I ask the court to order:\n1\. Pay what it approved\.\n2\. Pay me \$11,000\./);
  assert.deepEqual((await call("court_claim", { ...ask, state: "Texas" }, tx)).missing, ["events", "orders"]);

  const adr = { state: "California", name: "Dana Whitfield", other: "Elm Way HOA", dispute: "They have not paid for the roof repair.", want: "Payment in full." };
  assert.match(String((await call("adr_request", adr)).document), /§5935[\s\S]*deemed rejected/);
  assert.deepEqual((await call("adr_request", { ...adr, state: "Texas" }, tx)).missing, ["basis"]);
  assert.doesNotMatch(String((await call("adr_request", { ...adr, state: "Texas", basis: "our rules" }, `${tx} Our rules give mediation.`)).document), /§/);

  assert.ok(onTopic("How to file a small claim at the clerk's window", "small-claims"));
  const sheet = tripSheet({ state: "Texas", place: "Travis County", items: { fee: { value: "The fee is $54.", url: "https://x.gov" }, serve: { value: "A constable serves it.", url: "https://x.gov" } }, checked: "2026-12-27", kind: "small-claims" });
  assert.ok(sheet.rows.some((r) => r.label === "Serving the other side"));
  assert.doesNotMatch(sheet.head, /not family or partners/);
  const nc = "I am Dana Whitfield at 12 Elm Way in Raleigh, North Carolina. 8 of our 40 homes signed a request for a special meeting of the Elm Way HOA to remove the president. We delivered it to the secretary on September 1. The board has sent no notice.";
  const meet = { state: "North Carolina", name: "Dana Whitfield", home: "12 Elm Way", other: "Elm Way HOA", delivered: "September 1", signed: 8, homes: 40, items: ["Remove the president"], events: ["The board has sent no notice."] };
  const order = await call("meeting_order", meet, nc);
  assert.match(String(order.document), /55A-7-03[\s\S]*September 1, 2026|55A-7-03[\s\S]*09\/01\/2026/);
  assert.match(String(order.document), /signed by owners of 8 of 40 homes/);
  assert.match(String((await call("meeting_order", { ...meet, delivered: "August 3" }, nc)).error), /never gave/);
  assert.match(String((await call("meeting_order", { ...meet, state: "Colorado" }, nc.replace("North Carolina", "Colorado"))).error), /do not need a court/);
  assert.match(String((await call("meeting_order", { ...meet, state: "Oklahoma" }, nc.replace("North Carolina", "Oklahoma"))).error), /1062/);
  assert.match(String((await call("meeting_order", { ...meet, state: "Maryland" }, nc.replace("North Carolina", "Maryland"))).error), /have read no Maryland law/);
  console.log("filing ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
