import assert from "node:assert/strict";
import { isPacket, PACKET_FORMS, run, type Lookup, type PacketForm, type Wrong } from "./court-packet";
import { isForm } from "./form-guide";

const now = new Date("2026-12-27T18:00:00Z");
// 真正的核对在 fill-form 里，接线时传进来；这里只认“exact 的格子必须是他打过的”。
const wrong: Wrong = (said, key, value, exact) => (exact && !said.toLowerCase().includes(value.toLowerCase()) ? `they never typed this ${key}` : undefined);
const looked: unknown[] = [];
const lookup: Lookup = async (ask) => (looked.push(ask), { title: `Filing in ${ask.place}, ${ask.state}`, rows: [] });
const clean = (d: unknown) => {
  assert.equal(typeof d, "string");
  assert.doesNotMatch(String(d), /FretGone|fretgone|this reference|Reply to this email|\[|homepage|undefined/);
};

(async () => {
  const said = "I am Priya Raman, 12 Alder Court, Fernhill Community Association, Alameda County, California. The board cuts 42 trees Monday.";
  const call = (form: PacketForm, facts: Record<string, unknown>, s = said) => run(form, facts, { said: s, ip: "1.2.3.4" }, wrong, { now, lookup });
  const me = { state: "California", hoaName: "Fernhill Community Association", name: "Priya Raman", home: "12 Alder Court" };

  assert.ok(isPacket("tow_court") && !isPacket("protection_order"));
  for (const f of PACKET_FORMS) assert.ok(isForm(f), f);

  // 缺什么退回去问；州和名字不是他说的不写。
  assert.deepEqual((await call("urgent_stop", {})).missing, ["state", "act", "facts"]);
  assert.match(String((await call("urgent_stop", { ...me, state: "Oregon", act: "x", facts: "y" })).error), /not Oregon/);
  assert.match(String((await call("urgent_stop", { ...me, name: "Jane Doe", act: "cut trees", facts: "I saw it." })).error), /never typed this name/);
  assert.match(String((await call("urgent_stop", { ...me, act: "shut off my water", facts: "I saw it." })).error), /own urgent court rules/);

  const urgent = await call("urgent_stop", { ...me, act: "cut 42 trees", facts: "The board cut trees.", place: "Alameda" });
  assert.match(String(urgent.document), /PART 2\. MY STATEMENT OF FACTS/);
  assert.equal(urgent.filed_by_us, false);
  assert.deepEqual(looked, [{ state: "California", place: "Alameda County", kind: "urgent-stop" }]);
  assert.ok((urgent.court as { title: string }).title);

  const bind = await call("binding_order", { ...me, issues: ["It refused to show the records."], fix: "Show the records." });
  clean(bind.document);
  assert.match(String(bind.document), /Fernhill/);
  assert.deepEqual((await call("binding_order", { state: "California" })).missing, ["hoaName", "issues", "name", "fix"]);

  // 每个州走哪一条分支都不能漏出邮件里的话。
  for (const state of ["Arizona", "Nevada", "California", "Florida", "Alaska", "Virginia"]) {
    const s = `${said.replace("California", state)}`;
    for (const form of ["binding_order", "injunctive_relief"] as const) {
      const got = await call(form, { ...me, state, issues: ["a"], orders: ["Fix the drain."], fix: "Fix it." }, s);
      clean(got.document);
    }
  }

  const tow = { state: "California", when: "July 12", name: "Priya Raman", company: "Northline Towing", amount: "$285", noSign: true };
  const towSaid = `${said} Northline Towing towed my car July 12 and I paid $285. No sign.`;
  for (const form of ["tow_report", "tow_card_dispute", "tow_court", "tow_letter"] as const) clean((await call(form, tow, towSaid)).document);
  assert.match(String((await call("tow_court", tow, towSaid)).document), /22658/);
  assert.deepEqual((await call("tow_card_dispute", { state: "California" }, towSaid)).missing, ["when", "name", "amount", "company"]);

  assert.deepEqual((await call("court_window", {})).missing, ["state", "county", "kind"]);
  assert.match(String((await call("court_window", { state: "California", county: "Marin", kind: "harassment" })).error), /county/);
  const down = await run("court_window", { state: "California", county: "Alameda", kind: "harassment" }, { said }, wrong, { lookup: async () => null });
  assert.match(JSON.stringify(down.court), /could not look up/);
  console.log("court-packet ok");
})();

// 以前收到的签名：只算签过这一句的。
(async () => {
  const said = "I am Priya Raman, 12 Alder Court, Fernhill Community Association, California.";
  const record = { ref: "r1", text: "We ask the board to repair the drainage behind Alder Court.\nThank you.", lines: ["We ask the board to repair the drainage behind Alder Court.", "Thank you."], signed: [{ name: "Ann Lee", home: "Unit 4" }, { name: "Bo Cruz", home: "" }], homes: 2 };
  const asked: string[] = [];
  const signatures = async (key: string) => (asked.push(key), [record]);
  const call = (orders: string[]) => run("injunctive_relief", { state: "California", hoaName: "Fernhill Community Association", name: "Priya Raman", orders }, { said, key: "web:v1" }, (s, k, v) => (v.includes("drainage") ? "they never typed this" : undefined), { now: new Date("2026-12-27T18:00:00Z"), signatures });

  const hit = await call(["Repair the drainage behind Alder Court"]);
  assert.match(String(hit.document), /2 homes signed the text below\. It includes item 1 above\./);
  assert.match(String(hit.document), /Signed: Ann Lee \(Unit 4\); Bo Cruz/);
  assert.doesNotMatch(String(hit.document), /asked the board for this/);
  assert.equal(hit.other_signatures, undefined);
  assert.deepEqual(asked, ["web:v1"]);

  const other = await call(["Hold the annual election."]);
  assert.doesNotMatch(String(other.document), /Ann Lee|SIGNATURES/);
  assert.equal((other.other_signatures as unknown[]).length, 1);
  assert.doesNotMatch(JSON.stringify(other.other_signatures), /Ann Lee/);

  const down = await run("injunctive_relief", { state: "California", hoaName: "Fernhill Community Association", name: "Priya Raman", orders: ["Fix the gate."] }, { said, key: "web:v1" }, () => undefined, { signatures: async () => { throw new Error("db down"); } });
  assert.match(String(down.document), /Fix the gate/);
  console.log("court-packet signatures ok");
})();
