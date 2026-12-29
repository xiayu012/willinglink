import assert from "node:assert/strict";
import { datesToWatch } from "@/workers/gmail/filing-watch.mjs";
import { agencyComplaint, official } from "./agency-complaint";
import { run } from "./fill-form";

(async () => {
  const said = "I am Ana Ruiz, 12 Alder Court, California. Maple Court HOA ignored my three requests for the meeting minutes since March.";
  const want = ["office", "happened", "asked", "name", "home"];
  const facts = { level: "state", state: "California", happened: "I asked for the minutes and got nothing.", asked: "Make the association give me the minutes.", name: "Ana Ruiz", home: "12 Alder Court", hoaName: "Maple Court HOA", tried: ["Three written requests since March"] };
  const got = agencyComplaint(facts, want);
  assert.match(String(got.document), /To: California Attorney General[\s\S]*What I have already tried:\n- Three written requests/);
  assert.match((got.steps as string[]).join("\n"), /8216[\s\S]*We never file for you[\s\S]*tell us you filed/);
  assert.ok((agencyComplaint({ ...facts, level: "local", office: "Code Enforcement", website: "https://evil.example.com" }, want).steps as string[]).every((s) => !s.includes("evil")));
  assert.ok(official("https://www.lacity.gov/report") && !official("http://lacity.gov.example.com/x"));
  assert.deepEqual(agencyComplaint({ level: "local" }, want).left, want);
  assert.match((agencyComplaint({ ...facts, level: "hud" }, want).steps as string[]).join("\n"), /one year/);
  // 它点名州里别的部门：照它的写，不换成管协会的那个，也不带那边的办法；点的就是那个、没点名的照旧。
  const rights = agencyComplaint({ ...facts, office: "California Civil Rights Department" }, want);
  assert.match(String(rights.document), /To: California Civil Rights Department/);
  assert.ok(!JSON.stringify(rights).includes("Attorney General"));
  assert.match(String(agencyComplaint({ ...facts, office: "The California Attorney General" }, want).document), /To: California Attorney General/);
  // 编出来的名字和日子过不了 fill_form 那道核对。
  const bad = await run({ form: "agency_complaint", facts: { ...facts, name: "Jane Doe" } }, { key: "web:v", said });
  assert.ok((bad.left as string[]).includes("name") && !String(bad.document).includes("Jane Doe"));
  assert.match(String(bad.document), /Complaint from \[your name\]/);
  assert.equal(bad.filed_by_us, false);

  const today = "2026-12-27";
  for (const t of ["I reported it to animal control today.", "We filed a complaint with code enforcement yesterday.", "我今天向消防递了投诉。"]) assert.ok(datesToWatch(t, { today }).length, t);
  assert.equal(datesToWatch("I reported it to my neighbor today.", { today }).length, 0);
  console.log("agency-complaint ok");
})();
